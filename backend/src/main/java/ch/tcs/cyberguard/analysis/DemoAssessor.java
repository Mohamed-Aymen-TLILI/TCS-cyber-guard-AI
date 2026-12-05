package ch.tcs.cyberguard.analysis;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Locale;

@Service
@ConditionalOnProperty(name="app.ai-mode",havingValue="demo")
public class DemoAssessor implements RiskAssessor {
    public Verdict assess(String text) {
        boolean suspicious=text.toLowerCase(Locale.ROOT).matches("(?s).*(urgent|pay|payment|paiement|password|mot de passe|verify|vérifi|konto|paga).*");
        return new Verdict(suspicious ? Risk.HIGH : Risk.UNKNOWN, suspicious ? 0.78 : 0.2,
            suspicious ? List.of(Threat.PAYMENT_REQUEST,Threat.URGENCY,Threat.UNVERIFIED_DOMAIN) : List.of(Threat.INSUFFICIENT_CONTEXT),
            List.of(Advice.DO_NOT_SHARE_CODES,Advice.VERIFY_OFFICIAL_CHANNEL,Advice.DO_NOT_PAY));
    }
}
