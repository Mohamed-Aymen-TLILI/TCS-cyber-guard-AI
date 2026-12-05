package ch.tcs.cyberguard.config;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.boot.web.client.RestClientCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Value("${app.cors-origins}") private String[] origins;
    @Override public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**").allowedOrigins(origins).allowedMethods("GET","POST").allowedHeaders("Content-Type","X-Team-Token");
    }
    @Bean RestClientCustomizer timeouts(@Value("${spring.ai.openai.custom-headers.User-Agent}") String userAgent) {
        return builder -> { var factory=new SimpleClientHttpRequestFactory(); factory.setConnectTimeout(10000);
            factory.setReadTimeout(45000); builder.requestFactory(factory);
            builder.requestInterceptor((request,body,execution)->{
                request.getHeaders().set("User-Agent",userAgent);
                return execution.execute(request,body);
            }); };
    }
}
