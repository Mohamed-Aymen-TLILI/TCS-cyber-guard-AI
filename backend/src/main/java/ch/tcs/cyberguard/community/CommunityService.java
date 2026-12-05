package ch.tcs.cyberguard.community;

import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import ch.tcs.cyberguard.community.CommunityDtos.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;
import java.time.*;
import java.util.*;

@Service
public class CommunityService {
    private final JdbcClient db;
    private final Fingerprinter fingerprinter;
    private static final ZoneId ZURICH=ZoneId.of("Europe/Zurich");
    public CommunityService(JdbcClient db,Fingerprinter fingerprinter){this.db=db;this.fingerprinter=fingerprinter;}
    @Transactional public UUID save(Verdict verdict,List<String> indicators,boolean synthetic) {
        UUID id=UUID.randomUUID();
        db.sql("INSERT INTO analysis(id,risk,threat,synthetic,created_at) VALUES (?,?,?,?,?)")
            .params(id,verdict.risk().name(),verdict.threats().getFirst().name(),synthetic,OffsetDateTime.now(ZoneOffset.UTC)).update();
        for(String hash:indicators.stream().map(fingerprinter::hash).distinct().toList())
            db.sql("INSERT INTO analysis_indicator(analysis_id,fingerprint) VALUES (?,?)").params(id,hash).update();
        return id;
    }
    public int similar(List<String> indicators,boolean synthetic) {
        if(indicators.isEmpty()) return 0;
        return db.sql("""
            SELECT COUNT(DISTINCT r.id) FROM community_report r JOIN analysis a ON a.id=r.analysis_id
            JOIN analysis_indicator i ON i.analysis_id=a.id WHERE i.fingerprint IN (:hashes)
            AND a.synthetic=:synthetic AND r.created_at>=:since
            """).param("hashes",indicators.stream().map(fingerprinter::hash).toList()).param("synthetic",synthetic)
            .param("since",OffsetDateTime.now(ZoneOffset.UTC).minusDays(30)).query(Integer.class).single();
    }
    @Transactional public ReportReceipt report(ReportRequest request) {
        // The random analysis UUID is a short-lived capability; never exposed in public listings.
        var analysis=db.sql("SELECT id FROM analysis WHERE id=? AND created_at>=? FOR UPDATE")
            .params(request.analysisId(),OffsetDateTime.now(ZoneOffset.UTC).minusDays(1)).query(UUID.class).optional();
        if(analysis.isEmpty()) throw new ExpiredAnalysisException();
        var existing=db.sql("SELECT id FROM community_report WHERE analysis_id=?").param(request.analysisId()).query(UUID.class).optional();
        if(existing.isPresent()) return new ReportReceipt(existing.get(),true);
        int count=db.sql("SELECT COUNT(*) FROM analysis_indicator WHERE analysis_id=?").param(request.analysisId()).query(Integer.class).single();
        if(count==0) throw new IllegalArgumentException();
        UUID id=UUID.randomUUID();
        db.sql("INSERT INTO community_report(id,analysis_id,canton,created_at) VALUES (:id,:analysis,:canton,:now)")
            .param("id",id).param("analysis",request.analysisId()).param("canton",request.canton()==null?null:request.canton().name())
            .param("now",OffsetDateTime.now(ZoneOffset.UTC)).update();
        return new ReportReceipt(id,false);
    }
    public record Filter(OffsetDateTime start,OffsetDateTime end,Risk risk,Canton canton,boolean synthetic) {}
    public Filter filter(LocalDate from,LocalDate to,Risk risk,Canton canton,boolean synthetic) {
        LocalDate today=LocalDate.now(ZURICH);
        if(from==null) from=today.minusDays(29);
        if(to==null) to=today;
        if(from.isAfter(to) || from.isBefore(today.minusDays(365)) || to.isAfter(today)) throw new IllegalArgumentException();
        return new Filter(from.atStartOfDay(ZURICH).toOffsetDateTime(),to.plusDays(1).atStartOfDay(ZURICH).toOffsetDateTime(),risk,canton,synthetic);
    }
    private JdbcClient.StatementSpec query(String select,Filter f,String suffix) {
        String sql=select+" FROM community_report r JOIN analysis a ON a.id=r.analysis_id "+
            " WHERE r.created_at>=:start AND r.created_at<:end AND a.synthetic=:synthetic";
        if(f.risk()!=null)sql+=" AND a.risk=:risk";
        if(f.canton()!=null)sql+=" AND r.canton=:canton";
        var q=db.sql(sql+suffix).param("start",f.start()).param("end",f.end()).param("synthetic",f.synthetic());
        if(f.risk()!=null)q.param("risk",f.risk().name());
        if(f.canton()!=null)q.param("canton",f.canton().name());
        return q;
    }
    public List<Campaign> campaigns(Filter f,boolean warnings) {
        // Each pattern is an exact HMAC indicator match; no claim of unique victims or verified fraud.
        String select="SELECT i.fingerprint,a.risk,a.threat,r.canton,r.created_at FROM analysis_indicator i JOIN community_report r ON r.analysis_id=i.analysis_id JOIN analysis a ON a.id=i.analysis_id WHERE r.created_at>=:start AND r.created_at<:end AND a.synthetic=:synthetic";
        if(f.risk()!=null)select+=" AND a.risk=:risk";
        if(f.canton()!=null)select+=" AND r.canton=:canton";
        var q=db.sql(select+" ORDER BY r.created_at DESC").param("start",f.start()).param("end",f.end()).param("synthetic",f.synthetic());
        if(f.risk()!=null)q.param("risk",f.risk().name());if(f.canton()!=null)q.param("canton",f.canton().name());
        record Row(String hash,Risk risk,Threat threat,String canton,Instant date){}
        var rows=q.query((rs,n)->new Row(rs.getString(1),Risk.valueOf(rs.getString(2)),Threat.valueOf(rs.getString(3)),rs.getString(4),rs.getObject(5,OffsetDateTime.class).toInstant())).list();
        Map<String,List<Row>> groups=new LinkedHashMap<>();rows.forEach(r->groups.computeIfAbsent(r.hash(),k->new ArrayList<>()).add(r));
        List<Campaign> result=new ArrayList<>();
        groups.forEach((hash,group)->{
            Risk risk=group.stream().map(Row::risk).max(Comparator.comparingInt(CommunityService::severity)).orElse(Risk.UNKNOWN);
            if(group.size()>=3 && (!warnings || risk==Risk.HIGH))
                result.add(new Campaign(hash.substring(0,16),risk,group.getFirst().threat(),group.size(),group.stream().map(Row::canton).filter(Objects::nonNull).distinct().sorted().toList(),group.getFirst().date(),f.synthetic()));
        });
        return result.stream().sorted(Comparator.comparing(Campaign::lastSeen).reversed()).toList();
    }
    private static int severity(Risk risk){return switch(risk){case HIGH->3;case MEDIUM->2;case UNKNOWN->1;case LOW->0;};}
    public Statistics statistics(Filter f) {
        long count=query("SELECT COUNT(*)",f,"").query(Long.class).single();
        Map<String,Long> risk=new LinkedHashMap<>(),cantons=new TreeMap<>();
        for(Risk r:Risk.values())risk.put(r.name(),0L);
        query("SELECT a.risk,COUNT(*)",f," GROUP BY a.risk").query((rs,n)->{risk.put(rs.getString(1),rs.getLong(2));return 0;}).list();
        query("SELECT r.canton,COUNT(*)",f," GROUP BY r.canton").query((rs,n)->{if(rs.getString(1)!=null)cantons.put(rs.getString(1),rs.getLong(2));return 0;}).list();
        return new Statistics(count,campaigns(f,false).size(),risk,cantons,f.synthetic(),ZURICH.getId());
    }
    @Scheduled(fixedDelay=3600000) @Transactional public void purge() {
        db.sql("DELETE FROM analysis WHERE created_at<? OR (created_at<? AND id NOT IN (SELECT analysis_id FROM community_report))")
            .params(OffsetDateTime.now(ZoneOffset.UTC).minusDays(30),OffsetDateTime.now(ZoneOffset.UTC).minusDays(1)).update();
    }
    public static class ExpiredAnalysisException extends RuntimeException {}
}
