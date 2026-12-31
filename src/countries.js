// Phone numbers of all countries. The order is the order of the flags in public/flags.png (16 per line).
// code | dialing code | first digits dropped after the dialing code | possible lengths | main country of a shared code | example | own name | French | English
import { lang } from './i18n.js';
const ROWS = `
AC|247||5,6|1|40123|Ascension Island|Île de l’Ascension|Ascension Island
AD|376||6,8,9|1|312 345|Andorra|Andorre|Andorra
AE|971|0|5,6,7,8,9,10,11,12|1|50 123 4567|الإمارات العربية المتحدة|Émirats arabes unis|United Arab Emirates
AF|93|0|9|1|70 123 4567|افغانستان|Afghanistan|Afghanistan
AG|1|1|10||268 464 1234|Antigua & Barbuda|Antigua-et-Barbuda|Antigua & Barbuda
AI|1|1|10||264 235 1234|Anguilla|Anguilla|Anguilla
AL|355|0|6,7,8,9|1|67 212 3456|Shqipëri|Albanie|Albania
AM|374|0|8|1|77 123456|Հայաստան|Arménie|Armenia
AO|244||9|1|923 123 456|Angola|Angola|Angola
AR|54|0|10,11|1|9 11 2345 6789|Argentina|Argentine|Argentina
AS|1|1|10||684 733 1234|American Samoa|Samoa américaines|American Samoa
AT|43|0|4,5,6,7,8,9,10,11,12,13|1|664 123456|Österreich|Autriche|Austria
AU|61|0|5,6,7,8,9,10,12|1|412 345 678|Australia|Australie|Australia
AW|297||7|1|560 1234|Aruba|Aruba|Aruba
AX|358|0|5,6,7,8,9,10,11,12||41 2345678|Åland|Îles Åland|Åland Islands
AZ|994|0|9|1|40 123 45 67|Azərbaycan|Azerbaïdjan|Azerbaijan
BA|387|0|8,9|1|61 123 456|Bosna i Hercegovina|Bosnie-Herzégovine|Bosnia & Herzegovina
BB|1|1|10||246 250 1234|Barbados|Barbade|Barbados
BD|880|0|6,7,8,9,10|1|1812 345678|বাংলাদেশ|Bangladesh|Bangladesh
BE|32|0|8,9|1|450 00 12 34|België|Belgique|Belgium
BF|226||8|1|70 12 34 56|Burkina Faso|Burkina Faso|Burkina Faso
BG|359|0|6,7,8,9,12|1|43 012 345|България|Bulgarie|Bulgaria
BH|973||8|1|3600 1234|البحرين|Bahreïn|Bahrain
BI|257||8|1|79 56 12 34|Uburundi|Burundi|Burundi
BJ|229||10|1|01 95 12 34 56|Bénin|Bénin|Benin
BL|590|0|9||690 00 12 34|Saint-Barthélemy|Saint-Barthélemy|St. Barthélemy
BM|1|1|10||441 370 1234|Bermuda|Bermudes|Bermuda
BN|673||7|1|712 3456|Brunei|Brunei|Brunei
BO|591|0|8,9|1|71234567|Bolivia|Bolivie|Bolivia
BQ|599||7||318 1234|Caribbean Netherlands|Pays-Bas caribéens|Caribbean Netherlands
BR|55|0|8,9,10,11|1|11 96123 4567|Brasil|Brésil|Brazil
BS|1|1|10||242 359 1234|Bahamas|Bahamas|Bahamas
BT|975||7,8|1|17 12 34 56|འབྲུག|Bhoutan|Bhutan
BW|267||7,8,10|1|71 123 456|Botswana|Botswana|Botswana
BY|375|8|6,7,8,9,10,11|1|29 491 19 11|Беларусь|Biélorussie|Belarus
BZ|501||7,11|1|622 1234|Belize|Belize|Belize
CA|1|1|7,10||506 234 5678|Canada|Canada|Canada
CC|61|0|6,7,8,9,10,12||412 345 678|Kepulauan Cocos (Keeling)|Îles Cocos|Cocos (Keeling) Islands
CD|243|0|7,8,9,10|1|991 234 567|Congo-Kinshasa|Congo-Kinshasa|Congo - Kinshasa
CF|236||8|1|70 01 23 45|Ködörösêse tî Bêafrîka|République centrafricaine|Central African Republic
CG|242||9|1|06 123 4567|Congo-Brazzaville|Congo-Brazzaville|Congo - Brazzaville
CH|41|0|9,12|1|78 123 45 67|Schweiz|Suisse|Switzerland
CI|225||10|1|01 23 45 6789|Côte d’Ivoire|Côte d’Ivoire|Côte d’Ivoire
CK|682||5|1|71 234|Cook Islands|Îles Cook|Cook Islands
CL|56||9,10,11|1|2 2123 4567|Chile|Chili|Chile
CM|237||8,9|1|6 71 23 45 67|Cameroun|Cameroun|Cameroon
CN|86|0|7,8,9,10,11,12|1|131 2345 6789|中国|Chine|China
CO|57|0|8,10,11|1|321 1234567|Colombia|Colombie|Colombia
CR|506||8,10|1|8312 3456|Costa Rica|Costa Rica|Costa Rica
CU|53|0|6,7,8,10|1|5 1234567|Cuba|Cuba|Cuba
CV|238||7|1|991 12 34|Cabo Verde|Cap-Vert|Cape Verde
CW|599||7,8|1|9 518 1234|Curaçao|Curaçao|Curaçao
CX|61|0|6,7,8,9,10,12||412 345 678|Christmas Island|Île Christmas|Christmas Island
CY|357||8|1|96 123456|Κύπρος|Chypre|Cyprus
CZ|420||9,10,11,12|1|601 123 456|Česko|Tchéquie|Czechia
DE|49|0|4,5,6,7,8,9,10,11,12,13,14,15|1|1512 3456789|Deutschland|Allemagne|Germany
DJ|253||8|1|77 83 10 01|Djibouti|Djibouti|Djibouti
DK|45||8|1|34 41 23 45|Danmark|Danemark|Denmark
DM|1|1|10||767 225 1234|Dominica|Dominique|Dominica
DO|1|1|10||809 234 5678|República Dominicana|République dominicaine|Dominican Republic
DZ|213|0|8,9|1|551 23 45 67|الجزائر|Algérie|Algeria
EC|593|0|8,9,10,11|1|99 123 4567|Ecuador|Équateur|Ecuador
EE|372||7,8,10|1|5123 4567|Eesti|Estonie|Estonia
EG|20|0|8,9,10|1|10 01234567|مصر|Égypte|Egypt
EH|212|0|9||6 50 12 34 56|الصحراء الغربية|Sahara occidental|Western Sahara
ER|291|0|7|1|7 123 456|ኤርትራ|Érythrée|Eritrea
ES|34||9|1|612 34 56 78|España|Espagne|Spain
ET|251|0|9|1|91 123 4567|ኢትዮጵያ|Éthiopie|Ethiopia
FI|358|0|5,6,7,8,9,10,11,12|1|41 2345678|Suomi|Finlande|Finland
FJ|679||7,11|1|701 2345|Fiji|Fidji|Fiji
FK|500||5|1|51234|Falkland Islands|Îles Malouines|Falkland Islands
FM|691||7|1|350 1234|Micronesia|Micronésie|Micronesia
FO|298||6|1|21 12 34|Føroyar|Îles Féroé|Faroe Islands
FR|33|0|9|1|6 12 34 56 78|France|France|France
GA|241||7,8|1|06 03 12 34|Gabon|Gabon|Gabon
GB|44|0|7,9,10|1|7400 123456|United Kingdom|Royaume-Uni|United Kingdom
GD|1|1|10||473 403 1234|Grenada|Grenade|Grenada
GE|995|0|9|1|555 12 34 56|საქართველო|Géorgie|Georgia
GF|594|0|9|1|694 20 12 34|Guyane française|Guyane française|French Guiana
GG|44|0|7,9,10||7781 123456|Guernsey|Guernesey|Guernsey
GH|233|0|8,9|1|23 123 4567|Gaana|Ghana|Ghana
GI|350||8|1|57123456|Gibraltar|Gibraltar|Gibraltar
GL|299||6|1|22 12 34|Kalaallit Nunaat|Groenland|Greenland
GM|220||7,9|1|301 2345|Gambia|Gambie|Gambia
GN|224||8,9|1|601 12 34 56|Guinée|Guinée|Guinea
GP|590|0|9|1|690 00 12 34|Guadeloupe|Guadeloupe|Guadeloupe
GQ|240||9|1|222 123 456|Guinea Ecuatorial|Guinée équatoriale|Equatorial Guinea
GR|30||10,11,12|1|691 234 5678|Ελλάδα|Grèce|Greece
GT|502||8,11|1|5123 4567|Guatemala|Guatemala|Guatemala
GU|1|1|10||671 300 1234|Guam|Guam|Guam
GW|245||7,9|1|955 012 345|Guiné-Bissau|Guinée-Bissau|Guinea-Bissau
GY|592||7|1|609 1234|Guyana|Guyana|Guyana
HK|852||5,6,7,8,9,11|1|5123 4567|中国香港特别行政区|R.A.S. chinoise de Hong Kong|Hong Kong SAR China
HN|504||8,11|1|9123 4567|Honduras|Honduras|Honduras
HR|385|0|7,8,9|1|92 123 4567|Hrvatska|Croatie|Croatia
HT|509||8|1|34 10 1234|Haiti|Haïti|Haiti
HU|36|06|8,9|1|20 123 4567|Magyarország|Hongrie|Hungary
ID|62|0|7,8,9,10,11,12,13,14,15,16,17|1|812 345 678|Indonesia|Indonésie|Indonesia
IE|353|0|7,8,9,10|1|85 012 3456|Ireland|Irlande|Ireland
IL|972|0|7,8,9,10,11,12|1|50 234 5678|ישראל|Israël|Israel
IM|44|0|10||7924 123456|Isle of Man|Île de Man|Isle of Man
IN|91|0|8,9,10,11,12,13|1|81234 56789|भारत|Inde|India
IO|246||7|1|380 1234|British Indian Ocean Territory|Territoire britannique de l’océan Indien|British Indian Ocean Territory
IQ|964|0|8,9,10|1|791 234 5678|العراق|Irak|Iraq
IR|98|0|4,5,6,7,10|1|912 345 6789|ایران|Iran|Iran
IS|354||7,9|1|611 1234|Ísland|Islande|Iceland
IT|39||6,7,8,9,10,11,12|1|312 345 6789|Italia|Italie|Italy
JE|44|0|10||7797 712345|Jersey|Jersey|Jersey
JM|1|1|10||876 210 1234|Jamaica|Jamaïque|Jamaica
JO|962|0|8,9|1|7 9012 3456|الأردن|Jordanie|Jordan
JP|81|0|8,9,10,11,12,13,14,15,16,17|1|90 1234 5678|日本|Japon|Japan
KE|254|0|7,8,9,10|1|712 123456|Kenya|Kenya|Kenya
KG|996|0|9,10|1|700 123 456|Кыргызстан|Kirghizstan|Kyrgyzstan
KH|855|0|8,9,10|1|91 234 567|កម្ពុជា|Cambodge|Cambodia
KI|686|0|5,8|1|72001234|Kiribati|Kiribati|Kiribati
KM|269||7|1|321 23 45|جزر القمر|Comores|Comoros
KN|1|1|10||869 765 2917|St. Kitts & Nevis|Saint-Christophe-et-Niévès|St. Kitts & Nevis
KP|850|0|8,10|1|192 123 4567|북한|Corée du Nord|North Korea
KR|82|0|5,6,8,9,10,11,12,13,14|1|10 2000 0000|대한민국|Corée du Sud|South Korea
KW|965||7,8|1|500 12345|الكويت|Koweït|Kuwait
KY|1|1|10||345 323 1234|Cayman Islands|Îles Caïmans|Cayman Islands
KZ|7|8|10,14||771 000 9998|Казахстан|Kazakhstan|Kazakhstan
LA|856|0|8,9,10|1|20 23 123 456|ລາວ|Laos|Laos
LB|961|0|7,8|1|71 123 456|لبنان|Liban|Lebanon
LC|1|1|10||758 284 5678|St. Lucia|Sainte-Lucie|St. Lucia
LI|423|0|7,9|1|660 234 567|Liechtenstein|Liechtenstein|Liechtenstein
LK|94|0|9|1|71 234 5678|ශ්‍රී ලංකාව|Sri Lanka|Sri Lanka
LR|231|0|7,8,9|1|77 012 3456|Liberia|Liberia|Liberia
LS|266||8|1|5012 3456|Lesotho|Lesotho|Lesotho
LT|370|0|8|1|612 34567|Lietuva|Lituanie|Lithuania
LU|352||4,5,6,7,8,9,10,11|1|628 123 456|Luxembourg|Luxembourg|Luxembourg
LV|371||8|1|21 234 567|Latvija|Lettonie|Latvia
LY|218|0|9|1|91 2345678|ليبيا|Libye|Libya
MA|212|0|9|1|6 50 12 34 56|المغرب|Maroc|Morocco
MC|377|0|8,9|1|6 12 34 56 78|Monaco|Monaco|Monaco
MD|373|0|8|1|621 12 345|Republica Moldova|Moldavie|Moldova
ME|382|0|8,9|1|60 123 456|Црна Гора|Monténégro|Montenegro
MF|590|0|9||690 00 12 34|Saint-Martin|Saint-Martin|St. Martin
MG|261|0|9|1|32 12 345 67|Madagasikara|Madagascar|Madagascar
MH|692|1|7|1|235 1234|Marshall Islands|Îles Marshall|Marshall Islands
MK|389|0|8|1|72 345 678|Северна Македонија|Macédoine du Nord|North Macedonia
ML|223||8|1|65 01 23 45|Mali|Mali|Mali
MM|95|0|6,7,8,9,10|1|9 212 3456|မြန်မာ|Myanmar (Birmanie)|Myanmar (Burma)
MN|976|0|8,9,10|1|8812 3456|Монгол|Mongolie|Mongolia
MO|853||7,8|1|6612 3456|中国澳门特别行政区|R.A.S. chinoise de Macao|Macao SAR China
MP|1|1|10||670 234 5678|Northern Mariana Islands|Îles Mariannes du Nord|Northern Mariana Islands
MQ|596|0|9|1|696 20 12 34|Martinique|Martinique|Martinique
MR|222||8|1|22 12 34 56|موريتانيا|Mauritanie|Mauritania
MS|1|1|10||664 492 3456|Montserrat|Montserrat|Montserrat
MT|356||8|1|9696 1234|Malta|Malte|Malta
MU|230||7,8,10|1|5251 2345|Maurice|Maurice|Mauritius
MV|960||7,10|1|771 2345|Maldives|Maldives|Maldives
MW|265|0|7,9|1|991 23 45 67|Malawi|Malawi|Malawi
MX|52||10|1|222 123 4567|México|Mexique|Mexico
MY|60|0|8,9,10|1|12 345 6789|Malaysia|Malaisie|Malaysia
MZ|258||8,9|1|82 123 4567|Moçambique|Mozambique|Mozambique
NA|264|0|8,9|1|81 123 4567|Namibië|Namibie|Namibia
NC|687||6|1|75 12 34|Nouvelle-Calédonie|Nouvelle-Calédonie|New Caledonia
NE|227||8|1|93 12 34 56|Nijar|Niger|Niger
NF|672||6|1|3 81234|Norfolk Island|Île Norfolk|Norfolk Island
NG|234|0|10,11,12,13,14|1|802 123 4567|Nigeria|Nigeria|Nigeria
NI|505||8|1|8123 4567|Nicaragua|Nicaragua|Nicaragua
NL|31|0|5,6,7,8,9,10,11|1|6 12345678|Nederland|Pays-Bas|Netherlands
NO|47||5,8|1|40 61 23 45|Norge|Norvège|Norway
NP|977|0|8,10,11|1|984 1234567|नेपाल|Népal|Nepal
NR|674||7|1|555 1234|Nauru|Nauru|Nauru
NU|683||4,7|1|888 4012|Niue|Niue|Niue
NZ|64|0|5,6,7,8,9,10,11,12,13,14|1|21 123 4567|New Zealand|Nouvelle-Zélande|New Zealand
OM|968||7,8,9|1|9212 3456|عُمان|Oman|Oman
PA|507||7,8,10,11|1|6123 4567|Panamá|Panama|Panama
PE|51|0|8,9|1|912 345 678|Perú|Pérou|Peru
PF|689||6,8,9|1|87 12 34 56|Polynésie française|Polynésie française|French Polynesia
PG|675||7,8|1|7012 3456|Papua New Guinea|Papouasie-Nouvelle-Guinée|Papua New Guinea
PH|63|0|6,8,9,10,11,12,13|1|905 123 4567|Pilipinas|Philippines|Philippines
PK|92|0|8,9,10,11,12|1|301 2345678|پاکستان|Pakistan|Pakistan
PL|48||6,7,8,9,10|1|512 345 678|Polska|Pologne|Poland
PM|508|0|6,9|1|55 12 34|Saint-Pierre-et-Miquelon|Saint-Pierre-et-Miquelon|St. Pierre & Miquelon
PR|1|1|10||787 234 5678|Puerto Rico|Porto Rico|Puerto Rico
PS|970|0|8,9,10|1|599 123 456|الأراضي الفلسطينية|Territoires palestiniens|Palestinian Territories
PT|351||9|1|912 345 678|Portugal|Portugal|Portugal
PW|680||7|1|620 1234|Palau|Palaos|Palau
PY|595|0|6,7,8,9,10,11|1|961 456789|Paraguay|Paraguay|Paraguay
QA|974||7,8,9,11|1|3312 3456|قطر|Qatar|Qatar
RE|262|0|9|1|692 12 34 56|La Réunion|La Réunion|Réunion
RO|40|0|6,9|1|712 034 567|România|Roumanie|Romania
RS|381|0|6,7,8,9,10,11,12|1|60 1234567|Србија|Serbie|Serbia
RU|7|8|10,14|1|912 345 67 89|Россия|Russie|Russia
RW|250|0|8,9|1|720 123 456|U Rwanda|Rwanda|Rwanda
SA|966|0|9,10|1|51 234 5678|المملكة العربية السعودية|Arabie saoudite|Saudi Arabia
SB|677||5,7|1|74 21234|Solomon Islands|Îles Salomon|Solomon Islands
SC|248||7|1|2 510 123|Seychelles|Seychelles|Seychelles
SD|249|0|9|1|91 123 1234|السودان|Soudan|Sudan
SE|46|0|6,7,8,9,10,12|1|70 123 45 67|Sverige|Suède|Sweden
SG|65||8,10,11|1|8123 4567|Singapore|Singapour|Singapore
SH|290||4,5|1|51234|St. Helena|Sainte-Hélène|St. Helena
SI|386|0|5,6,7,8|1|31 234 567|Slovenija|Slovénie|Slovenia
SJ|47||5,8||41 23 45 67|Svalbard og Jan Mayen|Svalbard et Jan Mayen|Svalbard & Jan Mayen
SK|421|0|6,7,9|1|912 123 456|Slovensko|Slovaquie|Slovakia
SL|232|0|8|1|25 123456|Sierra Leone|Sierra Leone|Sierra Leone
SM|378||8,10|1|66 66 12 12|San Marino|Saint-Marin|San Marino
SN|221||9|1|70 123 45 67|Senegaal|Sénégal|Senegal
SO|252|0|6,7,8,9|1|7 1123456|Soomaaliya|Somalie|Somalia
SR|597||6,7|1|741 2345|Suriname|Suriname|Suriname
SS|211|0|9|1|977 123 456|جنوب السودان|Soudan du Sud|South Sudan
ST|239||7|1|981 2345|São Tomé e Príncipe|Sao Tomé-et-Principe|São Tomé & Príncipe
SV|503||7,8,11|1|7012 3456|El Salvador|Salvador|El Salvador
SX|1|1|10||721 520 5678|Sint Maarten|Saint-Martin (partie néerlandaise)|Sint Maarten
SY|963|0|8,9|1|944 567 890|سوريا|Syrie|Syria
SZ|268||8,9|1|7612 3456|Eswatini|Eswatini|Eswatini
TA|290||4||8999|Tristan da Cunha|Tristan da Cunha|Tristan da Cunha
TC|1|1|10||649 231 1234|Turks & Caicos Islands|Îles Turques-et-Caïques|Turks & Caicos Islands
TD|235||8|1|63 01 23 45|تشاد|Tchad|Chad
TG|228||8|1|90 11 23 45|Togo|Togo|Togo
TH|66|0|8,9,10,13|1|81 234 5678|ไทย|Thaïlande|Thailand
TJ|992||9|1|91 712 3456|Тоҷикистон|Tadjikistan|Tajikistan
TK|690||4,5,6,7|1|7290|Tokelau|Tokelau|Tokelau
TL|670||7,8|1|7721 2345|Timor-Leste|Timor oriental|Timor-Leste
TM|993|8|8|1|66 123456|Türkmenistan|Turkménistan|Turkmenistan
TN|216||8|1|20 123 456|تونس|Tunisie|Tunisia
TO|676||5,7|1|771 5123|Tonga|Tonga|Tonga
TR|90|0|7,10,12,13|1|501 234 56 78|Türkiye|Turquie|Türkiye
TT|1|1|10||868 291 1234|Trinidad & Tobago|Trinité-et-Tobago|Trinidad & Tobago
TV|688||5,6,7|1|90 1234|Tuvalu|Tuvalu|Tuvalu
TW|886|0|7,8,9,10,11|1|912 345 678|台湾|Taïwan|Taiwan
TZ|255|0|9|1|621 234 567|Tanzania|Tanzanie|Tanzania
UA|380|0|9,10|1|50 123 4567|Україна|Ukraine|Ukraine
UG|256|0|9|1|712 345678|Uganda|Ouganda|Uganda
US|1|1|10|1|201 555 0123|United States|États-Unis|United States
UY|598|0|4,5,6,7,8,9,10,11,12,13|1|94 231 234|Uruguay|Uruguay|Uruguay
UZ|998||9|1|91 234 56 78|Oʻzbekiston|Ouzbékistan|Uzbekistan
VA|39||6,7,8,9,10,11,12||312 345 6789|Città del Vaticano|État de la Cité du Vatican|Vatican City
VC|1|1|10||784 430 1234|St. Vincent & Grenadines|Saint-Vincent-et-les Grenadines|St. Vincent & Grenadines
VE|58|0|10|1|412 1234567|Venezuela|Venezuela|Venezuela
VG|1|1|10||284 300 1234|British Virgin Islands|Îles Vierges britanniques|British Virgin Islands
VI|1|1|10||340 642 1234|U.S. Virgin Islands|Îles Vierges des États-Unis|U.S. Virgin Islands
VN|84|0|7,8,9,10|1|912 345 678|Việt Nam|Viêt Nam|Vietnam
VU|678||5,7|1|591 2345|Vanuatu|Vanuatu|Vanuatu
WF|681||6,9|1|82 12 34|Wallis-et-Futuna|Wallis-et-Futuna|Wallis & Futuna
WS|685||5,6,7,10|1|72 12345|Samoa|Samoa|Samoa
XK|383|0|8,9,10,11,12|1|43 201 234|Kosovë|Kosovo|Kosovo
YE|967|0|7,8,9|1|712 345 678|اليمن|Yémen|Yemen
YT|262|0|9||639 01 23 45|Mayotte|Mayotte|Mayotte
ZA|27|0|5,6,7,8,9,10|1|71 123 4567|South Africa|Afrique du Sud|South Africa
ZM|260|0|9|1|95 5123456|Zambia|Zambie|Zambia
ZW|263|0|7,9,10|1|71 234 5678|Zimbabwe|Zimbabwe|Zimbabwe
`;
export const COUNTRIES = ROWS.trim().split('\n').map((l, i) => { const [cc, dial, trunk, sizes, main, example, own, fr, en] = l.split('|'); return { cc, dial, trunk, sizes: sizes.split(',').map(Number), main: !!main, example, own, fr, en, i }; });
const BY = new Map(COUNTRIES.map(c => [c.cc, c]));
export const country = cc => BY.get(cc) || BY.get('FR');
export const isCountry = cc => BY.has(cc);
const nameOf = c => lang() === 'en' ? c.en : c.fr;
export const countries = () => COUNTRIES.map(c => ({ ...c, name: nameOf(c) })).sort((a, b) => a.name.localeCompare(b.name, lang()));

// "06 12…" becomes "6 12…": people write the 0 even after +33.
const cut = (c, n) => c.trunk && n.startsWith(c.trunk) && c.sizes.includes(n.length - c.trunk.length) && (c.trunk[0] === '0' || !c.sizes.includes(n.length) || n.length - c.trunk.length === c.example.replace(/\D/g, '').length) ? n.slice(c.trunk.length) : n;
// Which country a full number (+…) belongs to. Codes like +1 are shared: prefer the restaurant's country, then the main one.
function owner(digits, prefer) {
  for (let k = 3; k > 0; k--) {
    const all = COUNTRIES.filter(c => c.dial === digits.slice(0, k));
    if (all.length) return all.find(c => c.cc === prefer) || all.find(c => c.main) || all[0];
  }
  return null;
}
// Any way of writing a number → +33612345678, or null when it cannot be a phone number.
export function normalPhone(raw, cc = 'FR') {
  let p = String(raw || '').replace(/[^\d+]/g, ''); if (p.startsWith('00')) p = '+' + p.slice(2);
  let c = country(cc), n = p.replace(/\+/g, '');
  if (p.startsWith('+')) { c = owner(n, cc); if (!c) return null; n = n.slice(c.dial.length); }
  n = cut(c, n);
  const same = p.startsWith('+') ? COUNTRIES.filter(x => x.dial === c.dial) : [c];
  return n && !(c.cc === 'FR' && n[0] === '0') && same.some(x => x.sizes.includes(n.length)) ? `+${c.dial}${n}` : null;
}
// Same groups as the example when the length is the same.
const group = (c, n) => { const ex = c.example; if (ex.replace(/\D/g, '').length !== n.length) return n; let i = 0; return ex.replace(/\d/g, () => n[i++]); };
// For a form: the country and the rest of the number.
export function splitPhone(value, prefer = 'FR') {
  const v = String(value || ''), c = /^\+\d{6,15}$/.test(v) && owner(v.slice(1), prefer);
  return c ? { cc: c.cc, rest: group(c, v.slice(1 + c.dial.length)) } : { cc: isCountry(prefer) ? prefer : 'FR', rest: v };
}
// For reading: 06 12 34 56 78 in France, +216 20 123 456 elsewhere.
export function phoneText(value) {
  const c = /^\+\d{6,15}$/.test(value || '') && owner(value.slice(1)); if (!c) return value || '';
  const rest = group(c, value.slice(1 + c.dial.length));
  return c.cc === 'FR' && value.length === 12 ? `0${value.slice(3)}`.replace(/(\d\d)(?=\d)/g, '$1 ') : `+${c.dial} ${rest}`;
}
