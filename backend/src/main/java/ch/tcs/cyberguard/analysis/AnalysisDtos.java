package ch.tcs.cyberguard.analysis;

import jakarta.validation.constraints.*;
import java.util.List;
import java.util.UUID;

public final class AnalysisDtos {
    private AnalysisDtos() {}
    public enum Language { en, fr, de, it, rm }
    public enum Risk { LOW, MEDIUM, HIGH, UNKNOWN }
    public enum Threat { BRAND_IMPERSONATION, PAYMENT_REQUEST, CREDENTIAL_REQUEST, URGENCY, UNVERIFIED_DOMAIN, SUSPICIOUS_PHONE, INSUFFICIENT_CONTEXT }
    public enum Advice { DO_NOT_PAY, DO_NOT_SHARE_CODES, VERIFY_OFFICIAL_CHANNEL, BLOCK_AND_REPORT, ASK_TRUSTED_PERSON }
    public record TextRequest(@NotBlank @Size(max=12000) String text, @NotNull Language language,
                              @AssertTrue(message="Consent is required") boolean consent) {}
    public record UrlRequest(@NotBlank @Size(max=2048) String url, @NotNull Language language,
                             @AssertTrue boolean consent) {}
    public record PhoneRequest(@NotBlank @Pattern(regexp="[+0-9 ()\\-.]{5,30}") String phone, @NotNull Language language,
                               @AssertTrue boolean consent) {}
    // No model-authored prose or URLs reach the UI or database. Advice is selected from reviewed translations.
    public record Verdict(@NotNull Risk risk, @NotNull @DecimalMin("0.0") @DecimalMax("1.0") Double confidence,
                          @NotNull @Size(min=1,max=6) List<@NotNull Threat> threats,
                          @NotNull @Size(min=1,max=5) List<@NotNull Advice> recommendations) {}
    public record Result(UUID id, Risk risk, double confidence, List<Threat> threats, List<Advice> recommendations,
                         String source, boolean uncertain, int similarReports, boolean reportable) {}
}
