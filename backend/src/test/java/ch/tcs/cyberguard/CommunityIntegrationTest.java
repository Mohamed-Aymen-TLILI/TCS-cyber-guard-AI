package ch.tcs.cyberguard;
import ch.tcs.cyberguard.analysis.*;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import ch.tcs.cyberguard.community.*;
import ch.tcs.cyberguard.community.CommunityDtos.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"app.ai-mode=demo","spring.datasource.username=sa","spring.datasource.password=","app.fingerprint-key=synthetic-test-fingerprint-key-32-characters","app.email.token=test-gateway-secret-at-least-32-characters"})
@AutoConfigureMockMvc
class CommunityIntegrationTest {
 @Autowired MockMvc mvc;@Autowired JdbcClient db;@Autowired ObjectMapper mapper;
 @Autowired AnalysisService analysis;@Autowired CommunityService community;
 @DynamicPropertySource static void database(DynamicPropertyRegistry r){
  r.add("spring.datasource.url",()->System.getenv().getOrDefault("TEST_DATABASE_URL","jdbc:h2:mem:community;MODE=PostgreSQL;DB_CLOSE_DELAY=-1"));
  r.add("spring.datasource.username",()->System.getenv().getOrDefault("TEST_DATABASE_USER","sa"));
  r.add("spring.datasource.password",()->System.getenv().getOrDefault("TEST_DATABASE_PASSWORD",""));
 }
 @BeforeEach void reset(){db.sql("DELETE FROM analysis").update();}
 @Test void onlyExplicitReportsContributeAndAreIdempotent() throws Exception{
  var result=analysis.analyze("Urgent pay https://parcel.example/token?email=person@example.org");
  assertThat(stats().reports()).isZero();
  var body=mapper.writeValueAsBytes(new ReportRequest(result.id(),Canton.VD,true));
  mvc.perform(post("/api/reports").contentType("application/json").content(body)).andExpect(status().isOk()).andExpect(jsonPath("$.alreadyReported").value(false));
  mvc.perform(post("/api/reports").contentType("application/json").content(body)).andExpect(status().isOk()).andExpect(jsonPath("$.alreadyReported").value(true));
  assertThat(stats().reports()).isEqualTo(1);
  assertThat(db.sql("SELECT fingerprint FROM analysis_indicator").query(String.class).single()).matches("[a-f0-9]{64}");
  assertThat(analysis.analyze("pay https://parcel.example/different").similarReports()).isEqualTo(1);
 }
 @Test void concurrentReportsCountOnce() throws Exception{
  var id=analysis.analyze("pay https://same.example").id();
  try(var pool=Executors.newFixedThreadPool(2)){
   var tasks=pool.invokeAll(List.<Callable<ReportReceipt>>of(()->community.report(new ReportRequest(id,Canton.GE,true)),()->community.report(new ReportRequest(id,Canton.GE,true))));
   assertThat(tasks.get(0).get().id()).isEqualTo(tasks.get(1).get().id());
  }
  assertThat(stats().reports()).isEqualTo(1);
 }
 @Test void correlationThresholdDateAndUrgencyFilters() throws Exception{
  for(int i=0;i<3;i++){var id=analysis.analyze("urgent payment https://pattern.example/"+i).id();community.report(new ReportRequest(id,Canton.VD,true));}
  mvc.perform(get("/api/alerts")).andExpect(status().isOk()).andExpect(jsonPath("$[0].reports").value(3)).andExpect(jsonPath("$[0].synthetic").value(true));
  mvc.perform(get("/api/statistics?urgency=MEDIUM")).andExpect(status().isOk()).andExpect(jsonPath("$.reports").value(0));
  mvc.perform(get("/api/statistics?urgency=HIGH&canton=VD")).andExpect(status().isOk()).andExpect(jsonPath("$.reports").value(3));
  mvc.perform(get("/api/statistics?canton=GE")).andExpect(jsonPath("$.reports").value(0));
  mvc.perform(get("/api/statistics?from=2026-12-04&to=2026-12-01")).andExpect(status().isBadRequest());
  mvc.perform(get("/api/statistics?urgency=INVALID")).andExpect(status().isBadRequest());
 }
 @Test void liveAndSyntheticDataNeverMix(){
  var id=community.save(new Verdict(Risk.HIGH,0.8,List.of(Threat.URGENCY),List.of(Advice.DO_NOT_PAY)),List.of("domain:parcel.example"),false);
  community.report(new ReportRequest(id,null,true));
  assertThat(stats().reports()).isZero();assertThat(analysis.analyze("pay https://parcel.example").similarReports()).isZero();
 }
 @Test void alertsHonorDateAndUrgencyFiltersWhileKeepingSevenDayDefault() throws Exception {
  for(int i=0;i<3;i++){var id=analysis.analyze("urgent payment https://older-pattern.example/"+i).id();community.report(new ReportRequest(id,Canton.VD,true));}
  db.sql("UPDATE community_report SET created_at=?").param(OffsetDateTime.now(ZoneOffset.UTC).minusDays(10)).update();
  LocalDate today=LocalDate.now(ZoneId.of("Europe/Zurich"));
  String period="from="+today.minusDays(29)+"&to="+today;
  mvc.perform(get("/api/alerts")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
  mvc.perform(get("/api/alerts?"+period+"&canton=VD")).andExpect(status().isOk()).andExpect(jsonPath("$[0].reports").value(3));
  mvc.perform(get("/api/alerts?"+period+"&urgency=MEDIUM")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
  mvc.perform(get("/api/alerts?from="+today+"&to="+today.minusDays(1))).andExpect(status().isBadRequest());
 }
 @Test void rejectsUnsupportedImagesAndNonHttpUrls()throws Exception{
  mvc.perform(multipart("/api/analyze/image").file(new MockMultipartFile("image","fake.png","image/png","<html>not an image</html>".getBytes())).param("language","en").param("consent","true")).andExpect(status().isBadRequest());
  mvc.perform(post("/api/analyze/url").contentType("application/json").content("{\"url\":\"file:///etc/passwd\",\"language\":\"en\",\"consent\":true}")).andExpect(status().isBadRequest());
  mvc.perform(post("/api/analyze/url").contentType("application/json").content("{\"url\":\"https://user:password@example.com\",\"language\":\"en\",\"consent\":true}")).andExpect(status().isBadRequest());
 }
 @Test void emailRequiresGatewayAuthenticationAndDeduplicatesRetries()throws Exception{
  var email=mapper.writeValueAsBytes(Map.of("eventId",UUID.randomUUID(),"plainText","urgent pay https://email.example","language","fr","consent",true));
  mvc.perform(post("/api/email/inbound").contentType("application/json").content(email)).andExpect(status().isUnauthorized());
  mvc.perform(post("/api/email/inbound").header("Authorization","Bearer test-gateway-secret-at-least-32-characters").contentType("application/json").content(email)).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(false));
  mvc.perform(post("/api/email/inbound").header("Authorization","Bearer test-gateway-secret-at-least-32-characters").contentType("application/json").content(email)).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(true));
  assertThat(db.sql("SELECT COUNT(*) FROM analysis").query(Integer.class).single()).isEqualTo(1);
  assertThat(stats().reports()).isZero();
 }
 @Test void retentionRemovesExpiredCapabilitiesAndReports(){
  var unreported=analysis.analyze("pay https://old.example").id();
  var reported=analysis.analyze("pay https://old-reported.example").id();community.report(new ReportRequest(reported,null,true));
  db.sql("UPDATE analysis SET created_at=? WHERE id=?").params(OffsetDateTime.now().minusDays(2),unreported).update();
  db.sql("UPDATE analysis SET created_at=? WHERE id=?").params(OffsetDateTime.now().minusDays(31),reported).update();
  community.purge();assertThat(db.sql("SELECT COUNT(*) FROM analysis").query(Integer.class).single()).isZero();assertThat(stats().reports()).isZero();
 }
 @Test void reportingWithoutConsentRejected()throws Exception{
  var id=analysis.analyze("pay https://privacy.example").id();
  mvc.perform(post("/api/reports").contentType("application/json").content(mapper.writeValueAsBytes(new ReportRequest(id,null,false)))).andExpect(status().isBadRequest());
 }
 @Test void oversizedJsonIsRejectedBeforeDeserialization()throws Exception{
  mvc.perform(post("/api/analyze/text").contentType("application/json").content(mapper.writeValueAsBytes(Map.of("text","a".repeat(66000),"language","en","consent",true)))).andExpect(status().isPayloadTooLarge());
 }
 private Statistics stats(){return community.statistics(community.filter(null,null,null,null,true));}
}
