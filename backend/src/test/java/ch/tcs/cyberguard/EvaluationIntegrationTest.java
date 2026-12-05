package ch.tcs.cyberguard;

import ch.tcs.cyberguard.analysis.*;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import ch.tcs.cyberguard.evaluation.*;
import ch.tcs.cyberguard.evaluation.EvaluationController.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.*;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"app.ai-mode=live","app.fingerprint-key=synthetic-test-fingerprint-key-32-characters","app.tests.token=test-library-access-code-at-least-32-characters"})
@AutoConfigureMockMvc
class EvaluationIntegrationTest {
    static final String KEY="test-library-access-code-at-least-32-characters";
    @Autowired MockMvc mvc;@Autowired JdbcClient db;@Autowired ObjectMapper mapper;@Autowired EvaluationService service;
    @MockitoBean RiskAssessor assessor;
    @DynamicPropertySource static void database(DynamicPropertyRegistry r){
        r.add("spring.datasource.url",()->System.getenv().getOrDefault("TEST_DATABASE_URL","jdbc:h2:mem:evaluation;MODE=PostgreSQL;DB_CLOSE_DELAY=-1"));
        r.add("spring.datasource.username",()->System.getenv().getOrDefault("TEST_DATABASE_USER","sa"));
        r.add("spring.datasource.password",()->System.getenv().getOrDefault("TEST_DATABASE_PASSWORD",""));
    }
    @BeforeEach void setup(){db.sql("DELETE FROM test_example").update();db.sql("DELETE FROM analysis").update();reset(assessor);when(assessor.assess(anyString())).thenReturn(verdict(Risk.HIGH));}
    Verdict verdict(Risk risk){return new Verdict(risk,.7,List.of(Threat.URGENCY),List.of(Advice.VERIFY_OFFICIAL_CHANNEL));}
    EvaluationService.Example add(Expected expected){return service.add(new NewExample("Review message https://test.example/?secret=hidden private@example.org",Language.fr,Origin.SYNTHETIC,expected,true));}
    @Test void privateRoutesRequireTokenAndSavingRequiresSpecificConsent()throws Exception{
        mvc.perform(get("/api/tests")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("TEAM_ACCESS_REQUIRED"));
        mvc.perform(get("/api/tests").header("X-Team-Token","incorrect")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/tests/examples").header("X-Team-Token",KEY).contentType("application/json").content(mapper.writeValueAsBytes(new NewExample("sample",Language.fr,Origin.SYNTHETIC,Expected.UNCERTAIN,false)))).andExpect(status().isBadRequest());
        assertThat(service.list().examples()).isEmpty();verifyNoInteractions(assessor);
    }
    @Test void emailPreparationIsStatelessRedactedAndConsentPrecedesParsing()throws Exception{
        var file=new MockMultipartFile("email","sample.eml","message/rfc822",("From: private@example.org\r\nSubject: Example\r\nContent-Type: text/html; charset=utf-8\r\n\r\n<p>Pay https://scam.example/private?email=secret@example.org</p><script>EXECUTE</script>").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        mvc.perform(multipart("/api/prepare/email").file(file).param("language","fr").param("consent","false")).andExpect(status().isBadRequest());
        var result=mvc.perform(multipart("/api/prepare/email").file(file).param("language","fr").param("consent","true")).andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store")).andReturn();
        assertThat(result.getResponse().getContentAsString()).contains("[URL domain=scam.example]").doesNotContain("private","secret","EXECUTE","example.org");
        assertThat(db.sql("SELECT COUNT(*) FROM analysis").query(Integer.class).single()).isZero();assertThat(service.list().examples()).isEmpty();verifyNoInteractions(assessor);
    }
    @Test void savedEvaluationNeverCreatesCommunityDataAndCannotBeReported()throws Exception{
        var e=add(Expected.SCAM);assertThat(e.text()).contains("[EMAIL]","[URL domain=test.example]").doesNotContain("hidden","private@");
        mvc.perform(post("/api/tests/evaluate").header("X-Team-Token",KEY).contentType("application/json").content(mapper.writeValueAsBytes(new ExampleAction(e.id(),false)))).andExpect(status().isBadRequest());verifyNoInteractions(assessor);
        var r=service.evaluate(e.id());
        assertThat(r.risk()).isEqualTo("HIGH");assertThat(service.list().summary().correct()).isEqualTo(1);
        assertThat(db.sql("SELECT COUNT(*) FROM analysis").query(Integer.class).single()).isZero();assertThat(db.sql("SELECT COUNT(*) FROM community_report").query(Integer.class).single()).isZero();
        mvc.perform(post("/api/reports").contentType("application/json").content(mapper.writeValueAsBytes(Map.of("analysisId",r.id(),"consent",true)))).andExpect(status().isNotFound());
        service.delete(e.id());assertThat(db.sql("SELECT COUNT(*) FROM test_run").query(Integer.class).single()).isZero();
    }
    @Test void statisticsUseLatestAttemptAndSeparateAbstentionsFailuresAndUnknownLabels(){
        var scam=add(Expected.SCAM);service.evaluate(scam.id());
        when(assessor.assess(anyString())).thenReturn(verdict(Risk.LOW));service.evaluate(scam.id()); // Latest false negative, not an additional case.
        var legitimate=add(Expected.LEGITIMATE);when(assessor.assess(anyString())).thenReturn(verdict(Risk.HIGH));service.evaluate(legitimate.id());
        service.evaluate(add(Expected.UNCERTAIN).id());
        when(assessor.assess(anyString())).thenReturn(verdict(Risk.MEDIUM));service.evaluate(add(Expected.SCAM).id());
        when(assessor.assess(anyString())).thenThrow(new AnalysisUnavailableException());service.evaluate(add(Expected.SCAM).id());
        var stats=service.list().summary();assertThat(stats.evaluated()).isEqualTo(3);assertThat(stats.correct()).isZero();assertThat(stats.falseNegatives()).isEqualTo(1);assertThat(stats.falsePositives()).isEqualTo(1);assertThat(stats.inconclusive()).isEqualTo(1);assertThat(stats.uncertainLabels()).isEqualTo(1);assertThat(stats.failures()).isEqualTo(1);
        db.sql("UPDATE test_run SET source='DEMO'").update();assertThat(service.list().summary().evaluated()).isZero();assertThat(service.list().summary().demoRuns()).isEqualTo(4);
    }
    @Test void retentionDeletesCorpusAndResults(){
        var e=add(Expected.SCAM);service.evaluate(e.id());db.sql("UPDATE test_example SET created_at=?").param(OffsetDateTime.now().minusDays(31)).update();service.purge();assertThat(service.list().examples()).isEmpty();assertThat(service.list().latest()).isEmpty();
    }
}
