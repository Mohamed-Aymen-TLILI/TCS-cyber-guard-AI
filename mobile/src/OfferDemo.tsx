import React from 'react';
import {Text,View} from 'react-native';
import {Button,Notice} from './components';
import {C,s} from './styles';
import type {Language} from './api';

export const OFFER_DEMO=`EXEMPLE SYNTHÉTIQUE — fausse offre TCS, créé pour la démonstration.
Expéditeur affiché : TCS Service Clients <cadeau@tcs-cadeau.example>
Objet : Votre kit de secours gratuit vous attend !
Nous prétendons vous offrir un kit TCS d’une valeur de CHF 127. Répondez à six questions pour le recevoir.
Pour débloquer le cadeau, payez CHF 1.90 de livraison dans les 30 minutes sur https://tcs-cadeau.example/claim.
Saisissez votre numéro de carte, sa date d’expiration, son cryptogramme et le code de sécurité reçu par SMS.
Sans confirmation immédiate, votre cadeau sera annulé.`;
const copy:Record<Language,{button:string;title:string;notice:string;expected:string;action:string}>={
 fr:{button:'Démo : fausse offre TCS',title:'Un cadeau qui demande votre carte',notice:'Exemple fictif inspiré d’une offre frauduleuse. Le paiement, le délai et la demande de code sont ajoutés pour la démonstration ; ils ne figuraient pas dans la capture fournie. Aucun lien n’est actif.',expected:'Résultat attendu par l’équipe : risque élevé. Le verdict réel reste celui d’Apertus ; aucun rouge n’est imposé.',action:'Évaluer dans les tests d’équipe'},
 en:{button:'Demo: fake TCS offer',title:'A gift asking for your card',notice:'Synthetic example inspired by a fraudulent offer. Payment, deadline and security-code requests were added for this demo; they were absent from the supplied screenshot. No link is active.',expected:'Team expectation: high risk. The actual assessment comes from Apertus; no red verdict is forced.',action:'Evaluate in team tests'},
 de:{button:'Demo: falsches TCS-Angebot',title:'Ein Geschenk verlangt Ihre Karte',notice:'Fiktives Beispiel. Zahlung, Frist und Code-Anfrage wurden für die Demo ergänzt und standen nicht im ursprünglichen Screenshot. Keine aktiven Links.',expected:'Erwartung des Teams: hohes Risiko. Apertus bestimmt die tatsächliche Bewertung; Rot wird nicht erzwungen.',action:'In Teamtests auswerten'},
 it:{button:'Demo: falsa offerta TCS',title:'Un regalo chiede la tua carta',notice:'Esempio sintetico. Pagamento, scadenza e richiesta del codice sono aggiunti per la demo e non erano nello screenshot originale. Nessun link attivo.',expected:'Attesa del team: rischio elevato. La valutazione reale proviene da Apertus; il rosso non è imposto.',action:'Valuta nei test del team'},
 rm:{button:'Demo: falsa offerta TCS',title:'In regal dumonda vossa carta',notice:'Exempel fictiv. Pajament, termin e dumonda dal code èn agiuntads per la demo e mancavan en la captura originala. Naginas colliaziuns activas.',expected:'Spetga da l’equipa: ristg aut. Apertus dat la valitaziun reala; cotschen na vegn betg sfurzà.',action:'Valitar en ils tests da l’equipa'}
};
export const offerDemoLabel=(language:Language)=>copy[language].button;
export function OfferDemo({language,onEvaluate}:{language:Language;onEvaluate:()=>void}){const t=copy[language];return <>
 <Text accessibilityRole="header" style={s.title}>{t.title}</Text><Notice>{t.notice}</Notice>
 <View style={[s.card,{borderTopWidth:7,borderTopColor:C.yellow}]}><Text style={s.eyebrow}>SYNTHETIC · FR</Text><Text selectable style={s.bodyText}>{OFFER_DEMO}</Text></View>
 <Text style={s.muted}>{t.expected}</Text><Button label={t.action} onPress={onEvaluate}/>
 </>;}
