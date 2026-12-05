package ch.tcs.cyberguard.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.util.*;

@Component
public class RequestLimits extends OncePerRequestFilter {
    private record Window(long start,int count) {}
    private final Map<String,Window> windows=new HashMap<>();
    private synchronized boolean allow(String ip){
        long now=System.currentTimeMillis();
        windows.entrySet().removeIf(e->now-e.getValue().start()>60000);
        if(windows.size()>=2048 && !windows.containsKey(ip))return false;
        Window w=windows.getOrDefault(ip,new Window(now,0));
        if(w.count()>=30)return false;
        windows.put(ip,new Window(w.start(),w.count()+1));return true;
    }
    @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws ServletException,IOException{
        response.setHeader("X-Content-Type-Options","nosniff");
        response.setHeader("Referrer-Policy","no-referrer");
        if(request.getRequestURI().startsWith("/api/"))response.setHeader("Cache-Control","no-store");
        if(request.getRequestURI().startsWith("/api/") && request.getMethod().equals("POST")){
            if(!allow(request.getRemoteAddr())){error(response,429,"RATE_LIMITED");return;}
            if(!Objects.toString(request.getContentType(),"").startsWith("multipart/") && request.getContentLengthLong()>65536){error(response,413,"PAYLOAD_TOO_LARGE");return;}
            if(Objects.toString(request.getContentType(),"").startsWith("application/json")){
                byte[] body=request.getInputStream().readNBytes(65537);
                if(body.length>65536){error(response,413,"PAYLOAD_TOO_LARGE");return;}
                var input=new ByteArrayInputStream(body);
                request=new HttpServletRequestWrapper(request){
                    @Override public ServletInputStream getInputStream(){return new ServletInputStream(){
                        @Override public int read(){return input.read();}
                        @Override public boolean isFinished(){return input.available()==0;}
                        @Override public boolean isReady(){return true;}
                        @Override public void setReadListener(ReadListener listener){throw new UnsupportedOperationException();}
                    };}
                };
            }
        }
        chain.doFilter(request,response);
    }
    private void error(HttpServletResponse response,int status,String code)throws IOException{
        response.setStatus(status);response.setContentType("application/json");response.getWriter().write("{\"code\":\""+code+"\",\"message\":\"Request limit exceeded\"}");
    }
}
