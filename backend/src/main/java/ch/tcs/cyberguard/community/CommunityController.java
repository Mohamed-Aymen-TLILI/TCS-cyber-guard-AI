package ch.tcs.cyberguard.community;
import ch.tcs.cyberguard.analysis.AnalysisDtos.Risk;
import ch.tcs.cyberguard.community.CommunityDtos.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import java.time.*;
import java.util.List;

@RestController
@RequestMapping("/api")
public class CommunityController {
    private final CommunityService service;
    private final boolean demo;
    public CommunityController(CommunityService service,@Value("${app.ai-mode}") String mode){this.service=service;demo=mode.equals("demo");}
    @PostMapping("/reports") public ReportReceipt report(@Valid @RequestBody ReportRequest request){return service.report(request);}
    @GetMapping("/campaigns") public List<Campaign> campaigns(@RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to,
        @RequestParam(required=false) Risk urgency,@RequestParam(required=false) Canton canton){return service.campaigns(service.filter(from,to,urgency,canton,demo),false).stream().limit(50).toList();}
    @GetMapping("/alerts") public List<Campaign> alerts(@RequestParam(required=false) Canton canton,
        @RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to,@RequestParam(required=false) Risk urgency){
        if(from==null)from=(to==null?LocalDate.now(ZoneId.of("Europe/Zurich")):to).minusDays(6);
        return service.campaigns(service.filter(from,to,urgency,canton,demo),true).stream().limit(50).toList();
    }
    @GetMapping("/statistics") public Statistics statistics(@RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to,
        @RequestParam(required=false) Risk urgency,@RequestParam(required=false) Canton canton){return service.statistics(service.filter(from,to,urgency,canton,demo));}
}
