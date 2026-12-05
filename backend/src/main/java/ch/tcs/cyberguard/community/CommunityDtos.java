package ch.tcs.cyberguard.community;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;

public final class CommunityDtos {
    private CommunityDtos(){}
    public enum Canton { AG,AI,AR,BE,BL,BS,FR,GE,GL,GR,JU,LU,NE,NW,OW,SG,SH,SO,SZ,TG,TI,UR,VD,VS,ZG,ZH }
    public record ReportRequest(@NotNull UUID analysisId,Canton canton,@AssertTrue boolean consent) {}
    public record ReportReceipt(UUID id,boolean alreadyReported) {}
    public record Campaign(String id,Risk risk,Threat threat,long reports,List<String> cantons,Instant lastSeen,boolean synthetic) {}
    public record Statistics(long reports,long campaigns,Map<String,Long> byRisk,Map<String,Long> byCanton,boolean synthetic,String timezone) {}
}
