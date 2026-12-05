package ch.tcs.cyberguard.analysis;

import org.springframework.stereotype.Component;
import java.net.IDN;
import java.net.URI;
import java.util.*;
import java.util.regex.Pattern;

@Component
public class ContentSanitizer {
    private static final Pattern URL=Pattern.compile("(?i)\\b(?:https?://|www\\.)[^\\s<>\"']+");
    private static final Pattern EMAIL=Pattern.compile("(?i)[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\\.[a-z]{2,}");
    private static final Pattern PHONE=Pattern.compile("(?<!\\w)\\+?\\d[\\d ()\\-.]{5,}\\d(?!\\w)");
    public record Sanitized(String text,List<String> indicators) {}
    public Sanitized sanitize(String raw) {
        List<String> indicators=new ArrayList<>();
        String text=raw.replaceAll("[\\p{Cc}&&[^\\n\\t]]","");
        // Reviewed OCR contains visible domain markers rather than URLs with private paths.
        // Recover only domains still present in the submitted text. Deleted indicators stay deleted.
        var reviewedDomains=Pattern.compile("\\[URL domain=([^\\]\\s]+)\\]").matcher(text);
        while(reviewedDomains.find()) {
            String candidate=reviewedDomains.group(1);
            try {
                String normalized=domain("https://"+candidate);
                if(candidate.equals(normalized))indicators.add("domain:"+normalized);
            } catch(IllegalArgumentException ignored) { /* Untrusted markers confer no authority. */ }
        }
        var matcher=URL.matcher(text); StringBuilder out=new StringBuilder();
        while(matcher.find()) {
            String domain;
            try { domain=domain(matcher.group().replaceAll("[.,;!?)]$","")); }
            catch(IllegalArgumentException e) { domain=null; }
            if(domain!=null)indicators.add("domain:"+domain);
            matcher.appendReplacement(out,java.util.regex.Matcher.quoteReplacement(domain==null?"[INVALID_URL]":"[URL domain="+domain+"]"));
        }
        matcher.appendTail(out); text=out.toString();
        text=EMAIL.matcher(text).replaceAll("[EMAIL]");
        // Remove common identifiers before phone extraction to avoid treating account numbers as phones.
        text=text.replaceAll("(?i)\\b[A-Z]{2}\\d{2}(?:[ ]?[A-Z0-9]){10,30}\\b","[ACCOUNT]");
        var phones=PHONE.matcher(text);
        while(phones.find()) {
            String number=phones.group().replaceAll("[^0-9]","");
            if(number.length()>=7 && number.length()<=15) indicators.add("phone:"+number.replaceFirst("^00",""));
        }
        text=PHONE.matcher(text).replaceAll("[NUMBER]");
        text=text.replaceAll("(?im)^(?:name|nom|prénom|prenom|address|adresse|indirizzo|sender|from|to|de|à)\\s*:.*$","[PERSONAL FIELD]");
        text=text.replaceAll("(?i)\\b(?:bearer\\s+)?[A-Za-z0-9_-]{24,}\\b","[TOKEN]");
        return new Sanitized(text,indicators.stream().distinct().limit(12).toList());
    }
    public String domain(String value) {
        try {
            URI uri=URI.create(value.startsWith("www.") ? "https://"+value : value);
            if(!List.of("http","https").contains(uri.getScheme()==null ? "" : uri.getScheme().toLowerCase(Locale.ROOT))
                || uri.getHost()==null || uri.getRawUserInfo()!=null) throw new IllegalArgumentException();
            String domain=IDN.toASCII(uri.getHost()).toLowerCase(Locale.ROOT).replaceFirst("\\.$","");
            if(domain.length()>253) throw new IllegalArgumentException();
            return domain;
        } catch(Exception e) { throw new IllegalArgumentException("Enter an absolute HTTP(S) URL without credentials."); }
    }
}
