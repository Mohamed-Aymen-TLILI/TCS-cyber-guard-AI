package ch.tcs.cyberguard.email;

import jakarta.mail.*;
import jakarta.mail.internet.*;
import org.jsoup.Jsoup;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import java.io.*;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.Semaphore;

/** Parses bounded bytes only. Never creates a mail transport, URL connection or HTML viewer. */
@Component
public class EmailTextExtractor {
    private static final int MAX_FILE=8*1024*1024, MAX_PART=256*1024;
    private final Semaphore slots=new Semaphore(2);
    public static class InvalidEmail extends RuntimeException {}
    public String extract(MultipartFile file) {
        if(file.isEmpty() || file.getSize()>MAX_FILE || file.getOriginalFilename()==null ||
            !file.getOriginalFilename().toLowerCase(Locale.ROOT).endsWith(".eml"))throw new InvalidEmail();
        if(!slots.tryAcquire())throw new InvalidEmail();
        try(var input=file.getInputStream()) {
            byte[] bytes=input.readNBytes(MAX_FILE+1);
            if(bytes.length>MAX_FILE)throw new InvalidEmail();
            var message=new MimeMessage(Session.getInstance(new Properties()),new ByteArrayInputStream(bytes));
            // Reject arbitrary text renamed .eml. Sender/recipient/transport headers never enter the result.
            if(message.getHeader("From")==null && message.getHeader("Subject")==null && message.getHeader("MIME-Version")==null)throw new InvalidEmail();
            String body=body(message,0,new int[]{0});
            if(body.isBlank())throw new InvalidEmail();
            String subject=message.getSubject();
            String result=(subject==null?"":"Subject: "+subject+"\n\n")+body;
            if(result.length()>12000)throw new InvalidEmail();
            return result;
        }catch(InvalidEmail e){throw e;}
        catch(Exception e){throw new InvalidEmail();}
        finally{slots.release();}
    }
    private String body(Part part,int depth,int[] visited) throws Exception {
        if(depth>12 || ++visited[0]>100)throw new InvalidEmail();
        if(Part.ATTACHMENT.equalsIgnoreCase(part.getDisposition()) || part.getFileName()!=null)return "";
        if(part.isMimeType("multipart/*")) {
            // MimeMultipart parses structure only. Attached messages and binary parts are never decoded.
            var multipart=(Multipart)part.getContent();
            if(multipart.getCount()>100)throw new InvalidEmail();
            if(part.isMimeType("multipart/alternative")) {
                for(int i=0;i<multipart.getCount();i++) {
                    var child=multipart.getBodyPart(i);
                    if(child.isMimeType("text/plain")) {String value=body(child,depth+1,visited);if(!value.isBlank())return value;}
                }
            }
            for(int i=0;i<multipart.getCount();i++) {
                String value=body(multipart.getBodyPart(i),depth+1,visited);
                if(!value.isBlank())return value;
            }
            return "";
        }
        if(!part.isMimeType("text/plain")&&!part.isMimeType("text/html"))return "";
        String charset=new ContentType(part.getContentType()).getParameter("charset");
        byte[] decoded;
        try(var stream=part.getInputStream()){decoded=stream.readNBytes(MAX_PART+1);}
        if(decoded.length>MAX_PART)throw new InvalidEmail();
        String value=new String(decoded,charset==null?StandardCharsets.UTF_8:Charset.forName(MimeUtility.javaCharset(charset)));
        if(part.isMimeType("text/html")) {
            var html=Jsoup.parse(value); // In-memory parsing, no connect(), no rendering.
            html.select("head,script,style,iframe,object,embed,svg,template").remove();
            for(var link:html.select("a[href]")) {
                String href=link.attr("href").trim();
                if(href.matches("(?is)^https?://.*") && href.length()<=2048)link.appendText(" ("+href+")");
            }
            value=html.body().wholeText();
        }
        return value.trim();
    }
}
