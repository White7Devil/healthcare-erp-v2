package com.healthcare.erp.patient.mapper.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("${app.security.clerk-password}")
    private String clerkPassword;

    @Value("${app.security.admin-password}")
    private String adminPassword;

    @Bean
    public UserDetailsService userDetailsService() {
        PasswordEncoder encoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();

        UserDetails clerk = User.withUsername("clerk")
                .password(encoder.encode(clerkPassword))
                .roles("CLERK")
                .build();

        UserDetails admin = User.withUsername("admin")
                .password(encoder.encode(adminPassword))
                .roles("ADMIN")
                .build();

        return new InMemoryUserDetailsManager(clerk, admin);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth
                        // Patient & Audit rules
                        .requestMatchers(HttpMethod.GET, "/api/v1/patients/audit-logs").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/patients/**").hasAnyRole("CLERK", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/patients/**").hasAnyRole("CLERK", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/patients/**").hasAnyRole("CLERK", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/patients/**").hasRole("ADMIN")

                        // 🚀 Appointment rules
                        .requestMatchers(HttpMethod.GET, "/api/v1/appointments/**").hasAnyRole("CLERK", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/appointments/**").hasAnyRole("CLERK", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/appointments/**").hasAnyRole("CLERK", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/appointments/**").hasRole("ADMIN")
                        .anyRequest().authenticated()
                )
                .httpBasic(Customizer.withDefaults());

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        // Allow connections from your React development server ports
        configuration.setAllowedOrigins(Arrays.asList("http://localhost:5173", "http://localhost:5174"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "Accept"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        // 🚀 FIXED: Register the configuration directly using a path pattern string mapping
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
