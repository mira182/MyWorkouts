package com.workouts.myworkouts.service.weight.withings;

import com.workouts.myworkouts.model.dto.weight.withings.WithingsTokenBodyDto;
import com.workouts.myworkouts.model.dto.weight.withings.WithingsTokenResponseDto;
import com.workouts.myworkouts.model.entity.withings.WithingsToken;
import com.workouts.myworkouts.repository.weight.withings.WithingsTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class WithingsOAuthServiceImpl implements WithingsOAuthService {

    private static final Duration EXPIRY_SKEW = Duration.ofMinutes(2);

    private static final long DEFAULT_EXPIRY_SECONDS = Duration.ofHours(3).toSeconds();

    private final WithingsTokenRepository tokenRepository;

    private static final String OAUTH_TOKEN_URL = "https://wbsapi.withings.net/v2/oauth2";

    private static final String OUATH_URL= "https://account.withings.com/oauth2_user/authorize2?response_type=code&scope=user.metrics";

    private static final String DEFAULT_STATE = "/weight";

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${withings.client-id}")
    private String clientId;

    @Value("${withings.client-secret}")
    private String clientSecret;

    @Value("${withings.redirect-uri}")
    private String redirectUri;

    @Override
    public String getWithingsAuthUrl(String state) {
        return UriComponentsBuilder.fromUriString(OUATH_URL)
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", redirectUri)
                .queryParam("state", state != null && !state.isBlank() ? state : DEFAULT_STATE)
                .encode()
                .toUriString();
    }

    @Override
    @Transactional
    public WithingsTokenResponseDto exchangeAuthorizationCode(String authorizationCode) {
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("action", "requesttoken");
        body.add("client_id", clientId);
        body.add("client_secret", clientSecret);
        body.add("grant_type", "authorization_code");
        body.add("code", authorizationCode);
        body.add("redirect_uri", redirectUri);

        final WithingsTokenResponseDto response = requestToken(body);

        if (response != null && response.getStatus() == 0 && response.getBody() != null) {
            storeToken(response.getBody());
        }

        return response;
    }

    @Override
    @Transactional
    public Optional<String> getValidAccessToken() {
        return tokenRepository.findTopByOrderByIdDesc()
                .map(token -> Instant.now().isBefore(token.getExpiresAt().minus(EXPIRY_SKEW))
                        ? token.getAccessToken()
                        : refresh(token));
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isConnected() {
        return tokenRepository.findTopByOrderByIdDesc().isPresent();
    }

    private String refresh(WithingsToken token) {
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("action", "requesttoken");
        body.add("client_id", clientId);
        body.add("client_secret", clientSecret);
        body.add("grant_type", "refresh_token");
        body.add("refresh_token", token.getRefreshToken());

        final WithingsTokenResponseDto response;
        try {
            response = requestToken(body);
        } catch (RestClientException e) {
            log.warn("Withings token refresh failed to reach the API", e);
            return null;
        }

        if (response == null || response.getStatus() != 0 || response.getBody() == null) {
            // Withings rejected the refresh token (revoked/expired)
            // drop it and let the UI fall back to a fresh authorization.
            log.warn("Withings rejected the refresh token (status {}) — re-authorization needed",
                    response != null ? response.getStatus() : null);
            tokenRepository.delete(token);
            return null;
        }

        applyToken(token, response.getBody());
        tokenRepository.save(token);
        return token.getAccessToken();
    }

    private void storeToken(WithingsTokenBodyDto tokenBody) {
        final WithingsToken token = tokenRepository.findTopByOrderByIdDesc().orElseGet(WithingsToken::new);
        applyToken(token, tokenBody);
        tokenRepository.save(token);
    }

    private static void applyToken(WithingsToken token, WithingsTokenBodyDto tokenBody) {
        token.setAccessToken(tokenBody.getAccessToken());
        token.setRefreshToken(tokenBody.getRefreshToken());
        token.setExpiresAt(Instant.now().plusSeconds(
                tokenBody.getExpiresIn() != null ? tokenBody.getExpiresIn() : DEFAULT_EXPIRY_SECONDS));
    }

    private WithingsTokenResponseDto requestToken(MultiValueMap<String, String> body) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);

        return restTemplate.exchange(
                OAUTH_TOKEN_URL,
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                WithingsTokenResponseDto.class).getBody();
    }
}
