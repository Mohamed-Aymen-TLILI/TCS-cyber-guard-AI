import type {Language} from './api';
const en={
 vigieHello:'Hi! I’m CYBERGUARD.',welcomeQuestion:'A strange message?',welcomePromise:'Let’s check it together.',
 chooseTitle:'What would you like to check?',chooseHint:'Choose how to share the suspicious content.',
 screenshotHint:'Import a screenshot, then review its text.',textHint:'Paste an SMS or a message.',linkHint:'Check a web address without opening it.',emailOptionHint:'Paste the email text or use forwarding.',
 emailPaste:'Paste the email text',whyResult:'Why this result?',noSimilarReports:'No similar community reports yet.',communityCaution:'Reports are signals, not proof of fraud.',
 resultEstimate:'An assessment, not a certainty.',shareTitle:'Help protect others',shareHint:'Only risk, hashed indicators and your optional canton are shared. No message or image.'
};
export const designTranslations:Record<Language,Record<keyof typeof en,string>>={en,
 fr:{vigieHello:'Salut ! Moi, c’est CYBERGUARD.',welcomeQuestion:'Un message étrange ?',welcomePromise:'Vérifions-le ensemble.',
 chooseTitle:'Que voulez-vous vérifier ?',chooseHint:'Choisissez comment partager le contenu suspect.',
 screenshotHint:'Importez une capture, puis vérifiez son texte.',textHint:'Collez un SMS ou un message.',linkHint:'Vérifiez une adresse web sans l’ouvrir.',emailOptionHint:'Collez le texte de l’email ou utilisez le transfert.',
 emailPaste:'Coller le texte de l’email',whyResult:'Pourquoi ce résultat ?',noSimilarReports:'Aucun signalement communautaire similaire pour le moment.',communityCaution:'Les signalements sont des indices, pas une preuve de fraude.',
 resultEstimate:'Une estimation, pas une certitude.',shareTitle:'Aidez à protéger les autres',shareHint:'Seuls le risque, les empreintes des indicateurs et le canton facultatif sont partagés. Aucun message ni image.'},
 de:{vigieHello:'Hallo! Ich bin CYBERGUARD.',welcomeQuestion:'Eine seltsame Nachricht?',welcomePromise:'Prüfen wir sie gemeinsam.',
 chooseTitle:'Was möchten Sie prüfen?',chooseHint:'Wählen Sie, wie Sie den verdächtigen Inhalt teilen.',
 screenshotHint:'Screenshot importieren und den Text prüfen.',textHint:'Eine SMS oder Nachricht einfügen.',linkHint:'Eine Webadresse prüfen, ohne sie zu öffnen.',emailOptionHint:'E-Mail-Text einfügen oder Weiterleitung nutzen.',
 emailPaste:'E-Mail-Text einfügen',whyResult:'Warum dieses Ergebnis?',noSimilarReports:'Noch keine ähnlichen Meldungen aus der Gemeinschaft.',communityCaution:'Meldungen sind Hinweise, kein Beweis für Betrug.',
 resultEstimate:'Eine Einschätzung, keine Gewissheit.',shareTitle:'Helfen Sie, andere zu schützen',shareHint:'Nur Risiko, gehashte Indikatoren und optional der Kanton werden geteilt. Keine Nachricht und kein Bild.'},
 it:{vigieHello:'Ciao! Sono CYBERGUARD.',welcomeQuestion:'Un messaggio strano?',welcomePromise:'Controlliamolo insieme.',
 chooseTitle:'Cosa vuoi controllare?',chooseHint:'Scegli come condividere il contenuto sospetto.',
 screenshotHint:'Importa uno screenshot e verifica il testo.',textHint:'Incolla un SMS o un messaggio.',linkHint:'Controlla un indirizzo web senza aprirlo.',emailOptionHint:'Incolla il testo dell’email o usa l’inoltro.',
 emailPaste:'Incolla il testo dell’email',whyResult:'Perché questo risultato?',noSimilarReports:'Ancora nessuna segnalazione simile dalla comunità.',communityCaution:'Le segnalazioni sono indizi, non prove di frode.',
 resultEstimate:'Una valutazione, non una certezza.',shareTitle:'Aiuta a proteggere gli altri',shareHint:'Sono condivisi solo rischio, impronte degli indicatori e cantone facoltativo. Nessun messaggio o immagine.'},
 rm:{vigieHello:'Allegra! Jau sun CYBERGUARD.',welcomeQuestion:'In messadi curius?',welcomePromise:'Controllain el ensemen.',
 chooseTitle:'Tge vulais vus controllar?',chooseHint:'Tschernai co cundivider il ccuntegn suspectus.',
 screenshotHint:'Importai ina captura e verifitgai il text.',textHint:'Incollai in SMS u in messadi.',linkHint:'Controllai ina adressa web senza l’avrir.',emailOptionHint:'Incollai il text da l’email u duvrai la transmissiun.',
 emailPaste:'Incollar il text da l’email',whyResult:'Pertge quest resultat?',noSimilarReports:'Anc naginas annunzias sumegliantas da la cuminanza.',communityCaution:'Annunzias èn indizis, betg ina cumprova d’engion.',
 resultEstimate:'Ina valitaziun, betg ina tschertadad.',shareTitle:'Gidai a proteger auters',shareHint:'Mo il ristg, las improntas dals indicaturs ed il chantun facultativ vegnan cundividids. Nagin messadi u maletg.'}
};
