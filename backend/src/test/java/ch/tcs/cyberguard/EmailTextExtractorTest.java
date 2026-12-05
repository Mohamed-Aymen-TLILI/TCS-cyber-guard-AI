package ch.tcs.cyberguard;

import ch.tcs.cyberguard.email.EmailTextExtractor;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import static org.assertj.core.api.Assertions.*;

class EmailTextExtractorTest {
    private final EmailTextExtractor extractor=new EmailTextExtractor();
    private String read(String raw){return extractor.extract(new MockMultipartFile("email","sample.eml","message/rfc822",raw.replace("\n","\r\n").getBytes(StandardCharsets.UTF_8)));}
    @Test void decodesBodyAndSubjectButExcludesPersonalTransportHeaders(){
        String result=read("From: Person <private@example.org>\nTo: secret@example.org\nSubject: =?UTF-8?B?QWxlcnRlIMOpdMOp?=\nMIME-Version: 1.0\nContent-Type: text/plain; charset=UTF-8\nContent-Transfer-Encoding: base64\n\n"+Base64.getEncoder().encodeToString("Payez immédiatement".getBytes(StandardCharsets.UTF_8)));
        assertThat(result).contains("Alerte été","Payez immédiatement").doesNotContain("private@example","secret@example","From:","To:");
    }
    @Test void prefersPlainTextAndNeverIncludesAttachmentOrNestedEmail(){
        String result=read("Subject: Example\nMIME-Version: 1.0\nContent-Type: multipart/mixed; boundary=outer\n\n"+
            "--outer\nContent-Type: text/plain\nContent-Disposition: attachment; filename=trap.txt\n\nATTACHED SECRET\n"+
            "--outer\nContent-Type: message/rfc822\n\nSubject: NESTED SECRET\n\nNested\n"+
            "--outer\nContent-Type: multipart/alternative; boundary=inner\n\n"+
            "--inner\nContent-Type: text/html\n\n<b>HTML alternative</b>\n"+
            "--inner\nContent-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: quoted-printable\n\nPlain =C3=A9mail\n--inner--\n--outer--");
        assertThat(result).contains("Plain émail").doesNotContain("ATTACHED SECRET","NESTED SECRET","HTML alternative");
    }
    @Test void htmlBecomesTextWithoutScriptsImagesOrActiveLinks(){
        String result=read("Subject: Example\nContent-Type: text/html; charset=utf-8\n\n<html><head><title>HIDDEN</title></head><body><script>EXECUTE</script><style>SECRET</style><p>Pay here <a href='https://never-contact.example/pay?token=abc'>Confirm</a></p><img src='https://never-contact.example/tracker'><a href='javascript:run()'>Other</a></body></html>");
        assertThat(result).contains("Pay here","Confirm","https://never-contact.example/pay?token=abc").doesNotContain("EXECUTE","HIDDEN","SECRET","tracker","javascript:","<");
    }
    @Test void rejectsNonEmailEmptyBodiesOversizedDecodedTextAndDeepMime(){
        assertThatThrownBy(()->read("not an email")).isInstanceOf(EmailTextExtractor.InvalidEmail.class);
        assertThatThrownBy(()->read("Subject: Empty\nContent-Type: application/octet-stream\n\nabc")).isInstanceOf(EmailTextExtractor.InvalidEmail.class);
        assertThatThrownBy(()->read("Subject: Large\n\n"+"x".repeat(12001))).isInstanceOf(EmailTextExtractor.InvalidEmail.class);
        String nested="Content-Type: text/plain\n\nHello";
        for(int i=0;i<15;i++)nested="Content-Type: multipart/mixed; boundary=b"+i+"\n\n--b"+i+"\n"+nested+"\n--b"+i+"--";
        String raw="Subject: Deep\n"+nested;
        assertThatThrownBy(()->read(raw)).isInstanceOf(EmailTextExtractor.InvalidEmail.class);
    }
}
