// Hand-written sentence frames for the generated drills.
export const FRAMES = {
  prep: `Ich fahre mit {} Bus zur Arbeit.|der|D|*mit* always takes the dative
Nach {} Kurs gehe ich nach Hause.|der|D|*nach* always takes the dative
Er wohnt bei {} Familie seiner Freundin.|die|D|*bei* always takes the dative
Seit {} Umzug schläft sie besser.|der|D|*seit* always takes the dative
Sie kommt gerade aus {} Büro.|das|D|*aus* always takes the dative
Das Geschenk ist von {} Tante aus Linz.|die|D|*von* always takes the dative
Gegenüber {} Bahnhof ist ein Café.|der|D|*gegenüber* takes the dative
Das Paket ist für {} Nachbarin.|die|A|*für* always takes the accusative
Ohne {} Brille sehe ich nichts.|die|A|*ohne* always takes the accusative
Wir gehen durch {} Park.|der|A|*durch* always takes the accusative
Das Auto ist gegen {} Baum gefahren.|der|A|*gegen* always takes the accusative
Die Kinder laufen um {} See.|der|A|*um* always takes the accusative
Das Buch liegt auf {} Tisch.|der|D|*Wo?* A position takes the dative
Ich lege das Buch auf {} Tisch.|der|A|*Wohin?* A movement takes the accusative
Das Bild hängt an {} Wand.|die|D|*Wo?* takes the dative
Sie hängt das Bild an {} Wand.|die|A|*Wohin?* takes the accusative
Die Katze schläft unter {} Bett.|das|D|*Wo?* takes the dative
Die Katze läuft unter {} Bett.|das|A|*Wohin?* takes the accusative
Stell den Stuhl neben {} Schrank!|der|A|*Wohin?* takes the accusative
Der Stuhl steht neben {} Schrank.|der|D|*Wo?* takes the dative
Wir treffen uns vor {} Kino.|das|D|*Wo?* takes the dative
Fahr das Auto vor {} Haus!|das|A|*Wohin?* takes the accusative
Der Schlüssel ist in {} Tasche.|die|D|*Wo?* takes the dative
Steck den Schlüssel in {} Tasche!|die|A|*Wohin?* takes the accusative
Zwischen {} Schule und dem Park ist eine Bäckerei.|die|D|*Wo?* takes the dative
Die Lampe hängt über {} Tisch.|der|D|*Wo?* takes the dative
Häng die Lampe über {} Tisch!|der|A|*Wohin?* takes the accusative
Hinter {} Haus ist ein Garten.|das|D|*Wo?* takes the dative
Ich warte auf {} Bus.|der|A|*warten auf* takes the accusative
Sie freut sich auf {} Urlaub.|der|A|*sich freuen auf* takes the accusative
Er denkt oft an {} Prüfung.|die|A|*denken an* takes the accusative
Wir nehmen an {} Kurs teil.|der|D|*teilnehmen an* takes the dative
Das hängt von {} Wetter ab.|das|D|*abhängen von* takes the dative
Sie interessiert sich für {} Stelle.|die|A|*sich interessieren für* takes the accusative
Ich habe Angst vor {} Hund.|der|D|*Angst haben vor* takes the dative
Er kümmert sich um {} Haushalt.|der|A|*sich kümmern um* takes the accusative
Wegen {} Wetters bleiben wir zu Hause.|das|G|*wegen* takes the genitive
Trotz {} Verspätung war er pünktlich.|die|G|*trotz* takes the genitive
Während {} Kurses bitte nicht telefonieren.|der|G|*während* takes the genitive
Innerhalb {} Stadt fährt die U-Bahn.|die|G|*innerhalb* takes the genitive
Aufgrund {} Sturms fiel der Zug aus.|der|G|*aufgrund* takes the genitive
Außerhalb {} Bürozeiten ist niemand da.|die|G|*außerhalb* takes the genitive, plural *der*
Statt {} Autos nehme ich das Rad.|das|G|*statt* takes the genitive
Ich helfe {} Nachbarin beim Umzug.|die|D|*helfen* takes the dative
Das Fahrrad gehört {} Bruder von Anna.|der|D|*gehören* takes the dative
Wir danken {} Team.|das|D|*danken* takes the dative
Sie gratuliert {} Kollegen zum Geburtstag.|der|D|*gratulieren* takes the dative
Der Film gefällt {} Publikum.|das|D|*gefallen* takes the dative
Ich frage {} Lehrer.|der|A|*fragen* takes the accusative
Er ruft {} Chef an.|der|A|*anrufen* takes the accusative
Laut {} Bericht steigen die Preise.|der|D|*laut* usually takes the dative
Entlang {} Flusses führt ein Radweg.|der|G|*entlang* before the noun takes the genitive
Ab {} ersten Mai gilt der neue Fahrplan.|der|D|*ab* takes the dative
Bis zu {} Haltestelle sind es fünf Minuten.|die|D|*zu* takes the dative`.split('\n').map(l => l.split('|')),
  k2: `An deiner Stelle {} ich zum Arzt gehen.|würde|Advice: *würde* + infinitive
{} Sie mir bitte helfen?|Könnten/Würden|Polite request
Ich {} gern mehr Zeit.|hätte|A wish: *hätte gern*
Du {} weniger arbeiten.|solltest|Advice with *sollen*
Wenn das Wetter besser {}, gingen wir spazieren.|wäre|Unreal condition
Es {} schön, wenn du mitkommen könntest.|wäre|A wish
Wenn ich das gewusst {}, wäre ich gekommen.|hätte|Unreal past: *hätte* + participle
Er tut so, als ob er alles {}.|wüsste/weiß|*als ob* + Konjunktiv II`.split('\n').map(l => l.split('|'))
};
// adjective, noun, gender index (0 m, 1 f, 2 n), plural, genitive, dative plural, kind
export const ADJ = `neu,Auto,2,Autos,Autos,Autos
alt,Haus,2,Häuser,Hauses,Häusern
klein,Wohnung,1,Wohnungen,Wohnung,Wohnungen
groß,Garten,0,Gärten,Gartens,Gärten
schön,Balkon,0,Balkone,Balkons,Balkonen
interessant,Buch,2,Bücher,Buches,Büchern
lang,Reise,1,Reisen,Reise,Reisen
schwierig,Aufgabe,1,Aufgaben,Aufgabe,Aufgaben
nett,Kollegin,1,Kolleginnen,Kollegin,Kolleginnen
jung,Lehrer,0,Lehrer,Lehrers,Lehrern
gut,Idee,1,Ideen,Idee,Ideen
wichtig,Termin,0,Termine,Termins,Terminen
kalt,Wasser,2,,Wassers,,mass
frisch,Brot,2,,Brotes,,mass
stark,Regen,0,,Regens,,mass
schwarz,Kaffee,0,,Kaffees,,mass
österreichisch,Wein,0,,Weines,,mass
warm,Milch,1,,Milch,,mass
schlecht,Wetter,2,,Wetters,,mass
rot,Kleid,2,Kleider,Kleides,Kleidern
blau,Hemd,2,Hemden,Hemdes,Hemden
billig,Jacke,1,Jacken,Jacke,Jacken
bequem,Schuh,0,Schuhe,Schuhs,Schuhen
laut,Straße,1,Straßen,Straße,Straßen
modern,Büro,2,Büros,Büros,Büros
freundlich,Nachbar,0,Nachbarn,Nachbarn,Nachbarn
lustig,Film,0,Filme,Films,Filmen
klar,Antwort,1,Antworten,Antwort,Antworten
lecker,Kuchen,0,Kuchen,Kuchens,Kuchen
ruhig,Zimmer,2,Zimmer,Zimmers,Zimmern
berühmt,Museum,2,Museen,Museums,Museen
öffentlich,Verkehrsmittel,2,Verkehrsmittel,Verkehrsmittels,Verkehrsmitteln
schnell,Zug,0,Züge,Zuges,Zügen
nächst,Woche,1,Wochen,Woche,Wochen
elektrisch,Fahrrad,2,Fahrräder,Fahrrads,Fahrrädern
heftig,Diskussion,1,Diskussionen,Diskussion,Diskussionen
sinnvoll,Vorschlag,0,Vorschläge,Vorschlags,Vorschlägen
gesund,Essen,2,,Essens,,mass
deutlich,Unterschied,0,Unterschiede,Unterschieds,Unterschieden
offen,Frage,1,Fragen,Frage,Fragen
wissenschaftlich,Studie,1,Studien,Studie,Studien
gesellschaftlich,Problem,2,Probleme,Problems,Problemen
flexibel>flexibl,Arbeitszeit,1,Arbeitszeiten,Arbeitszeit,Arbeitszeiten
teuer>teur,Restaurant,2,Restaurants,Restaurants,Restaurants
hoch>hoh,Berg,0,Berge,Berges,Bergen
dunkel>dunkl,Keller,0,Keller,Kellers,Kellern`.split('\n').map(l => { const p = l.split(','); return [p[0].split('>').at(-1), p[1], +p[2], p[3], p[4], p[5], p[6]]; });
export const RELS = `Das ist der Mann, {} nebenan wohnt.|der|subject, masculine
Das ist der Mann, {} ich gestern getroffen habe.|den|object of *treffen*, masculine
Das ist der Mann, {} ich geholfen habe.|dem|*helfen* + dative
Das ist der Mann, {} Auto gestohlen wurde.|dessen|whose: genitive, masculine
Kennst du die Frau, {} dort drüben steht?|die|subject, feminine
Die Frau, mit {} ich gesprochen habe, ist Ärztin.|der|*mit* + dative, feminine
Die Frau, {} Sohn in meiner Klasse ist, kommt aus Graz.|deren|whose: genitive, feminine
Das Buch, {} auf dem Tisch liegt, gehört mir.|das|subject, neuter
Das Haus, in {} wir wohnen, ist sehr alt.|dem|*in* + dative (where?), neuter
Die Leute, {} hier arbeiten, sind nett.|die|subject, plural
Die Freunde, mit {} ich in Urlaub fahre, wohnen in Bregenz.|denen|*mit* + dative plural
Die Kinder, {} Eltern arbeiten, essen in der Schule.|deren|whose: genitive plural
Der Zug, auf {} ich warte, hat Verspätung.|den|*warten auf* + accusative
Die Stelle, für {} ich mich interessiere, ist in Wien.|die|*sich interessieren für* + accusative
Das Thema, über {} wir diskutieren, ist schwierig.|das|*diskutieren über* + accusative
Der Kollege, {} ich das Dokument geschickt habe, ist krank.|dem|indirect object: dative
Die Stadt, {} ich besuchen möchte, liegt am Meer.|die|object, feminine
Das Kind, {} der Ball gehört, weint.|dem|*gehören* + dative
Die Gäste, {} ich eingeladen habe, kommen um acht.|die|object, plural
Der Autor, {} Roman verfilmt wurde, lebt in Zürich.|dessen|whose: genitive, masculine
Die Prüfung, auf {} ich mich vorbereite, ist im Juni.|die|*sich vorbereiten auf* + accusative
Das Projekt, an {} sie teilnimmt, dauert ein Jahr.|dem|*teilnehmen an* + dative
Die Firmen, bei {} ich mich beworben habe, antworten nicht.|denen|*sich bewerben bei* + dative plural
Der Arzt, zu {} ich gehe, spricht Türkisch.|dem|*zu* + dative
Das Mädchen, {} Fahrrad kaputt ist, geht zu Fuß.|dessen|whose: genitive, neuter
Die Regeln, an {} man sich halten muss, stehen hier.|die|*sich halten an* + accusative plural
Der Kuchen, {} du gebacken hast, schmeckt wunderbar.|den|object, masculine
Die Probleme, von {} er erzählt, kenne ich auch.|denen|*erzählen von* + dative plural`.split('\n').map(l => l.split('|'));
