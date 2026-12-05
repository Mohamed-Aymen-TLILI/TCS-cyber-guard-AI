package ch.tcs.cyberguard.community;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

@Component
public class Fingerprinter {
    private final byte[] key;
    public Fingerprinter(@Value("${app.fingerprint-key}") String key,@Value("${app.ai-mode}") String mode) {
        if(key.length()<32) throw new IllegalStateException("FINGERPRINT_KEY must contain at least 32 characters. Use the demo profile for synthetic data.");
        if(mode.equals("live") && key.startsWith("synthetic-demo"))throw new IllegalStateException("Replace the demo FINGERPRINT_KEY before live operation.");
        this.key=key.getBytes(StandardCharsets.UTF_8);
    }
    public String hash(String value) {
        try { var mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec(key,"HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch(Exception e){throw new IllegalStateException("Fingerprint unavailable");}
    }
}
