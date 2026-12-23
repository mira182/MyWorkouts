package com.workouts.myworkouts.config;

import com.workouts.myworkouts.model.entity.user.User;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtTokenUtilTest {

    private static final String OTHER_KEY = "another-signing-key-that-is-long-enough-for-hmac";

    private final JwtTokenUtil jwtTokenUtil = new JwtTokenUtil();

    @Test
    void aGeneratedTokenIsValidForItsUserOnly() {
        final User user = new User();
        user.setUsername("alice");

        final String token = jwtTokenUtil.generateToken(user);

        assertThat(JwtTokenUtil.getUsernameFromToken(token)).isEqualTo("alice");
        assertThat(JwtTokenUtil.validateToken(token, userDetails("alice"))).isTrue();
        assertThat(JwtTokenUtil.validateToken(token, userDetails("bob"))).isFalse();
    }

    @Test
    void anExpiredTokenIsRejected() {
        final String token = token(JwtAuthenticationFilter.SIGNING_KEY, Instant.now().minusSeconds(60));

        assertThatThrownBy(() -> JwtTokenUtil.validateToken(token, userDetails("alice")))
                .isInstanceOf(ExpiredJwtException.class);
    }

    @Test
    void aTokenSignedWithAnotherKeyIsRejected() {
        final String token = token(OTHER_KEY, Instant.now().plusSeconds(60));

        assertThatThrownBy(() -> JwtTokenUtil.getUsernameFromToken(token))
                .isInstanceOf(SignatureException.class);
    }

    private static String token(String key, Instant expiration) {
        return Jwts.builder()
                .subject("alice")
                .expiration(Date.from(expiration))
                .signWith(Keys.hmacShaKeyFor(key.getBytes(StandardCharsets.UTF_8)))
                .compact();
    }

    private static UserDetails userDetails(String username) {
        return org.springframework.security.core.userdetails.User.withUsername(username)
                .password("unused")
                .authorities("ROLE_ADMIN")
                .build();
    }
}
