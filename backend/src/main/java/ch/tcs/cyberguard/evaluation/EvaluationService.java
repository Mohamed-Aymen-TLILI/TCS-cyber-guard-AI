package ch.tcs.cyberguard.evaluation;

import ch.tcs.cyberguard.analysis.*;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import ch.tcs.cyberguard.evaluation.EvaluationController.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.time.*;
import java.util.*;

@Service
public class EvaluationService {
    public record Example(UUID id,String text,String language,String origin,String expected,Instant createdAt) {}
    public record Run(UUID id,UUID exampleId,String risk,Double confidence,String source,String errorCode,Instant createdAt) {}
    public record Summary(int examples,int evaluated,int correct,int falsePositives,int falseNegatives,int inconclusive,int uncertainLabels,int failures,int demoRuns) {}
    public record Library(List<Example> examples,List<Run> latest,Summary summary) {}
    private final JdbcClient db;
    private final ContentSanitizer sanitizer;
    private final AssessmentEngine engine;
    private final String source;
    public EvaluationService(JdbcClient db,ContentSanitizer sanitizer,AssessmentEngine engine,@Value("${app.ai-mode}") String mode){
        this.db=db;this.sanitizer=sanitizer;this.engine=engine;this.source=mode.equals("demo")?"DEMO":"APERTUS";
    }
    private List<Example> examples(){return db.sql("SELECT * FROM test_example ORDER BY created_at DESC,id").query((r,n)->new Example(r.getObject("id",UUID.class),r.getString("text"),r.getString("language"),r.getString("origin"),r.getString("expected"),r.getTimestamp("created_at").toInstant())).list();}
    public synchronized Example add(NewExample input){
        if(examples().size()>=200)throw new ResponseStatusException(HttpStatus.CONFLICT);
        String clean=sanitizer.sanitize(input.text()).text();
        if(clean.isBlank()||clean.length()>12000)throw new IllegalArgumentException();
        var e=new Example(UUID.randomUUID(),clean,input.language().name(),input.origin().name(),input.expected().name(),Instant.now());
        db.sql("INSERT INTO test_example(id,text,language,origin,expected,created_at) VALUES(?,?,?,?,?,?)")
            .params(e.id(),e.text(),e.language(),e.origin(),e.expected(),OffsetDateTime.ofInstant(e.createdAt(),ZoneOffset.UTC)).update();
        return e;
    }
    public Run evaluate(UUID id){
        var example=examples().stream().filter(e->e.id().equals(id)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        Verdict verdict=null;String error=null;
        try{verdict=engine.assess(example.text());}catch(AnalysisUnavailableException e){error="ANALYSIS_UNAVAILABLE";}
        var run=new Run(UUID.randomUUID(),id,verdict==null?null:verdict.risk().name(),verdict==null?null:verdict.confidence(),source,error,Instant.now());
        saveRun(run);
        return run;
    }
    private synchronized void saveRun(Run run){
        // Deletion may occur during the network call. Never resurrect a deleted example.
        if(db.sql("SELECT COUNT(*) FROM test_example WHERE id=?").param(run.exampleId()).query(Integer.class).single()==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        db.sql("INSERT INTO test_run(id,example_id,risk,confidence,source,error_code,created_at) VALUES(:id,:example,:risk,:confidence,:source,:error,:created)")
            .param("id",run.id()).param("example",run.exampleId()).param("risk",run.risk()).param("confidence",run.confidence())
            .param("source",run.source()).param("error",run.errorCode()).param("created",OffsetDateTime.ofInstant(run.createdAt(),ZoneOffset.UTC)).update();
        // Keep at most the last 20 attempts per example; every example expires after 30 days.
        db.sql("DELETE FROM test_run WHERE example_id=? AND id NOT IN (SELECT id FROM test_run WHERE example_id=? ORDER BY created_at DESC,id DESC LIMIT 20)").params(run.exampleId(),run.exampleId()).update();
    }
    public synchronized void delete(UUID id){db.sql("DELETE FROM test_example WHERE id=?").param(id).update();}
    @Scheduled(fixedDelay=3600000) @Transactional public synchronized void purge(){
        db.sql("DELETE FROM test_example WHERE created_at < ?").param(OffsetDateTime.now(ZoneOffset.UTC).minusDays(30)).update();
    }
    public synchronized Library list(){
        var examples=examples();
        var runs=db.sql("SELECT * FROM test_run ORDER BY created_at DESC,id DESC").query((r,n)->new Run(r.getObject("id",UUID.class),r.getObject("example_id",UUID.class),r.getString("risk"),(Double)r.getObject("confidence"),r.getString("source"),r.getString("error_code"),r.getTimestamp("created_at").toInstant())).list();
        var latest=new LinkedHashMap<UUID,Run>();runs.forEach(r->latest.putIfAbsent(r.exampleId(),r));
        int evaluated=0,correct=0,fp=0,fn=0,inconclusive=0,uncertain=0,failures=0,demo=0;
        for(var e:examples){
            var r=latest.get(e.id());if(r==null)continue;
            if(r.errorCode()!=null){failures++;continue;}
            if(r.source().equals("DEMO")){demo++;continue;}
            if(e.expected().equals("UNCERTAIN")){uncertain++;continue;}
            evaluated++;
            if(!List.of("HIGH","LOW").contains(r.risk())){inconclusive++;continue;}
            boolean positive=r.risk().equals("HIGH"), scam=e.expected().equals("SCAM");
            if(positive==scam)correct++;else if(positive)fp++;else fn++;
        }
        return new Library(examples,List.copyOf(latest.values()),new Summary(examples.size(),evaluated,correct,fp,fn,inconclusive,uncertain,failures,demo));
    }
}
