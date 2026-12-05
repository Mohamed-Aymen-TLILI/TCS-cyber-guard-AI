package ch.tcs.cyberguard.analysis;
import ch.tcs.cyberguard.analysis.AnalysisDtos.Verdict;
public interface RiskAssessor { Verdict assess(String sanitizedText); }
