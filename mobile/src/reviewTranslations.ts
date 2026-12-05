import type {Language} from './api';
const en={
 prepareStep:'1 / 2 · Read the screenshot',preparePrivacy:'The image is sent to this server to read and mask its text. Nothing is sent to Apertus at this step. The server does not retain the image or extracted text.',
 prepareConsent:'I agree to the server reading this image',prepareAction:'Read and mask text',preparing:'Reading and masking the text…',
 reviewStep:'2 / 2 · Review before AI',reviewTitle:'Check what you share',reviewNoAI:'No text has been sent to Apertus yet.',
 reviewHint:'Correct reading mistakes and remove any remaining names, addresses or private details. Automatic masking can miss information. Bracketed labels replace detected details. The original image is not visually anonymized.',
 reviewText:'Text to review',reviewConsent:'I have checked this text and agree to send it to Public AI for Apertus analysis',reviewAction:'Send reviewed text to Apertus',reviewCancel:'Discard and return home'
};
export const reviewTranslations:Record<Language,Record<keyof typeof en,string>>={en,
 fr:{prepareStep:'1 / 2 · Lire la capture',preparePrivacy:'L’image est envoyée à ce serveur pour lire et masquer son texte. Rien n’est envoyé à Apertus à cette étape. Le serveur ne conserve ni l’image ni le texte extrait.',
 prepareConsent:'J’accepte la lecture de cette image par le serveur',prepareAction:'Lire et masquer le texte',preparing:'Lecture et masquage du texte…',
 reviewStep:'2 / 2 · Vérifier avant l’IA',reviewTitle:'Vérifiez ce que vous partagez',reviewNoAI:'Aucun texte n’a encore été envoyé à Apertus.',
 reviewHint:'Corrigez les erreurs de lecture et retirez les noms, adresses ou détails privés restants. Le masquage automatique peut manquer des informations. Les mentions entre crochets remplacent les détails détectés. L’image originale n’est pas anonymisée visuellement.',
 reviewText:'Texte à vérifier',reviewConsent:'J’ai vérifié ce texte et j’accepte son envoi à Public AI pour une analyse Apertus',reviewAction:'Envoyer le texte vérifié à Apertus',reviewCancel:'Effacer et revenir à l’accueil'},
 de:{prepareStep:'1 / 2 · Screenshot lesen',preparePrivacy:'Das Bild wird an diesen Server gesendet, um den Text zu lesen und Angaben zu maskieren. In diesem Schritt wird nichts an Apertus gesendet. Der Server speichert weder das Bild noch den erkannten Text.',
 prepareConsent:'Ich stimme dem Lesen dieses Bildes durch den Server zu',prepareAction:'Text lesen und maskieren',preparing:'Text wird gelesen und maskiert…',
 reviewStep:'2 / 2 · Vor der KI prüfen',reviewTitle:'Prüfen Sie, was Sie teilen',reviewNoAI:'Noch kein Text wurde an Apertus gesendet.',
 reviewHint:'Korrigieren Sie Lesefehler und entfernen Sie verbleibende Namen, Adressen oder private Angaben. Die automatische Maskierung kann Angaben übersehen. Eckige Klammern ersetzen erkannte Angaben. Das Originalbild wird nicht visuell anonymisiert.',
 reviewText:'Text zur Prüfung',reviewConsent:'Ich habe den Text geprüft und stimme der Übermittlung an Public AI zur Apertus-Analyse zu',reviewAction:'Geprüften Text an Apertus senden',reviewCancel:'Verwerfen und zur Startseite'},
 it:{prepareStep:'1 / 2 · Leggi lo screenshot',preparePrivacy:'L’immagine viene inviata a questo server per leggere e mascherare il testo. In questa fase non viene inviato nulla ad Apertus. Il server non conserva né l’immagine né il testo estratto.',
 prepareConsent:'Acconsento alla lettura di questa immagine sul server',prepareAction:'Leggi e maschera il testo',preparing:'Lettura e mascheramento del testo…',
 reviewStep:'2 / 2 · Verifica prima dell’IA',reviewTitle:'Verifica ciò che condividi',reviewNoAI:'Nessun testo è stato ancora inviato ad Apertus.',
 reviewHint:'Correggi gli errori di lettura e rimuovi nomi, indirizzi o dettagli privati rimasti. Il mascheramento automatico può non rilevare tutti i dati. Le parentesi quadre sostituiscono i dettagli rilevati. L’immagine originale non viene anonimizzata visivamente.',
 reviewText:'Testo da verificare',reviewConsent:'Ho verificato il testo e acconsento all’invio a Public AI per l’analisi Apertus',reviewAction:'Invia il testo verificato ad Apertus',reviewCancel:'Elimina e torna alla home'},
 rm:{prepareStep:'1 / 2 · Leger la captura',preparePrivacy:'Il maletg vegn tramess a quest server per leger e zuppentar detagls dal text. En quest pass na vegn tramess nagut ad Apertus. Il server na conserva ni il maletg ni il text extratg.',
 prepareConsent:'Jau accept che il server legia quest maletg',prepareAction:'Leger e zuppentar detagls',preparing:'Il text vegn legì e purifitgà…',
 reviewStep:'2 / 2 · Verifitgar avant l’IA',reviewTitle:'Verifitgai tge che vus cundividais',reviewNoAI:'Anc nagin text è vegnì tramess ad Apertus.',
 reviewHint:'Curregì sbagls da lectura ed allontanai nums, adressas u detagls privats restants. La protecziun automatica po manchentar datas. Parentesas quadras remplazzan detagls chattads. Il maletg original na vegn betg anonimisà visualmain.',
 reviewText:'Text da verifitgar',reviewConsent:'Jau hai verifitgà il text ed accept da trametter el a Public AI per l’analisa Apertus',reviewAction:'Trametter il text verifitgà ad Apertus',reviewCancel:'Stizzar e turnar a chasa'}
};
