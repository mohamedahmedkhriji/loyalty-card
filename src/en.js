// English text. One line per sentence: French⇒English. {0}, {1}... are the parts filled in by the app and may move.
// After a change of a French sentence in the code, "npm test" says which line is missing here.
const TEXT = `
brevo.com⇒brevo.com
uptimerobot.com⇒uptimerobot.com
{0}/sante⇒{0}/sante
Collez la clé API de Brevo.⇒Paste the Brevo API key.
Cette clé n’est pas une clé API de Brevo. Elle commence par « xkeysib- ».⇒This is not a Brevo API key. It starts with “xkeysib-”.
Les emails ne sont pas encore réglés.⇒Emails are not set up yet.
Brevo bloque l’adresse de votre serveur. Dans Brevo, ouvrez la sécurité du compte et autorisez les nouvelles adresses IP.⇒Brevo blocks your server’s address. In Brevo, open the account security page and allow new IP addresses.
Brevo refuse cette clé. Créez une nouvelle clé API et collez-la ici.⇒Brevo refuses this key. Create a new API key and paste it here.
Brevo ne connaît pas cet expéditeur. Ajoutez-le et confirmez-le dans Brevo, puis réessayez.⇒Brevo does not know this sender. Add it and confirm it in Brevo, then try again.
Brevo a répondu : erreur {0}.⇒Brevo answered: error {0}.
Brevo ne répond pas. Vérifiez la connexion et réessayez.⇒Brevo does not answer. Check the connection and try again.
Nouveau mot de passe pour {0}⇒New password for {0}
Vous avez demandé un nouveau mot de passe pour {0}.⇒You asked for a new password for {0}.
Touchez le bouton pour le choisir. Le lien marche une seule fois, pendant une heure.⇒Touch the button to choose it. The link works once, for one hour.
Vous n’avez rien demandé ? Ne faites rien : votre mot de passe ne change pas.⇒You did not ask for this? Do nothing: your password does not change.
Choisir mon mot de passe⇒Choose my password
Le mot de passe doit avoir au moins 10 caractères.⇒The password must have at least 10 characters.
Mot de passe oublié ?⇒Forgot your password?
Mot de passe oublié⇒Forgotten password
Écrivez votre email. Vous recevez un lien pour choisir un nouveau mot de passe.⇒Write your email. You get a link to choose a new password.
Recevoir le lien⇒Get the link
Retour à la connexion⇒Back to login
Nouveau mot de passe⇒New password
Le même mot de passe encore une fois⇒The same password again
Ce lien ne marche plus. Demandez-en un nouveau.⇒This link does not work any more. Ask for a new one.
Si cet email a un compte, un lien arrive dans quelques minutes. Regardez aussi les courriers indésirables.⇒If this email has an account, a link arrives in a few minutes. Look in the spam folder too.
Votre demande est enregistrée. Votre conseiller va vous donner un nouveau mot de passe.⇒Your request is saved. Your advisor will give you a new password.
Les deux mots de passe sont différents.⇒The two passwords are different.
Mot de passe changé. Vous pouvez vous connecter.⇒Password changed. You can log in.
Enregistré. Envoyez-vous un email de test.⇒Saved. Send yourself a test email.
Email de test⇒Test email
Les emails marchent.⇒Emails work.
Envoyé à {0}. Regardez aussi les courriers indésirables.⇒Sent to {0}. Look in the spam folder too.
Vos clients apparaissent ici quand ils ont une carte et acceptent vos messages.⇒Your customers appear here when they have a card and accept your messages.
{0} n’a pas accepté les messages.⇒{0} did not agree to get messages.
L’email n’est pas parti. Ouvrez le restaurant et touchez « Donner un nouveau mot de passe ».⇒The email did not leave. Open the restaurant and touch “Give a new password”.
Emails et alertes⇒Emails and alerts
Emails et alertes{0}⇒Emails and alerts{0}
 : à régler⇒: to set up
Emails : {0}⇒Emails: {0}
1. Emails : {0}⇒1. Emails: {0}
réglés⇒ready
à régler⇒to set up
Ils servent au « Mot de passe oublié » des responsables et à vous prévenir d’une erreur.⇒They are used for the owners’ “Forgotten password” and to warn you about an error.
Comment faire, avec Brevo (gratuit)⇒How to do it, with Brevo (free)
Créez un compte sur⇒Create an account on
Dans Brevo, ajoutez un expéditeur avec votre email, puis confirmez-le avec le message reçu.⇒In Brevo, add a sender with your email, then confirm it with the message you get.
Dans Brevo, créez une⇒In Brevo, create an
clé API⇒API key
. Elle commence par xkeysib-.⇒. It starts with xkeysib-.
Collez-la ici. Ne l’envoyez à personne.⇒Paste it here. Do not send it to anyone.
Clé API{0}⇒API key{0}
 (vide : garder la clé actuelle)⇒ (empty: keep the current key)
Email expéditeur, confirmé dans Brevo⇒Sender email, confirmed in Brevo
Votre email, pour les alertes⇒Your email, for the alerts
M’envoyer un email de test⇒Send me a test email
2. Alerte si le site s’arrête⇒2. Alert if the site stops
Un site arrêté ne peut pas vous prévenir lui-même. Un service gratuit le regarde toutes les 5 minutes et vous écrit.⇒A stopped site cannot warn you itself. A free service looks at it every 5 minutes and writes to you.
Ajoutez un « monitor » de type HTTP avec cette adresse :⇒Add a “monitor” of type HTTP with this address:
Faites-le sur le site en ligne : cette adresse ne marche que sur ce PC.⇒Do this on the online site: this address works only on this PC.
Cette page répond OK seulement si le site et les cartes marchent.⇒This page answers OK only if the site and the cards work.
{0}, la carte qui fait revenir vos habitués⇒{0}, the card that brings your regulars back
La carte de fidélité des burgers et grills. On vous dit quels habitués ont disparu, et on les fait revenir.⇒The loyalty card for burger and grill restaurants. We tell you which regulars have disappeared, and we bring them back.
 à {0}⇒ in {0}
Vos habitués disparaissent sans prévenir.⇒Your regulars disappear without warning.
On les fait revenir.⇒We bring them back.
La carte de fidélité des burgers et des grills. On vous dit qui ne vient plus, et vous répondez juste OUI.⇒The loyalty card for burger and grill restaurants. We tell you who stopped coming, and you just answer YES.
Essayez avec le nom de votre restaurant⇒Try it with your restaurant’s name
Restaurant Grill⇒Restaurant Grill
Carte de Sarah⇒Sarah’s card
sur 10⇒out of 10
Voir les tampons⇒See the stamps
Voir le burger⇒See the burger
5 : une boisson⇒5: a drink
10 : un menu offert⇒10: a free meal
Chaque menu ajoute un ingrédient.⇒Each meal adds one ingredient.
Ajouter un tampon⇒Add a stamp
Vous connaissez leur commande par cœur. Mais savez-vous qui n’est pas venu depuis 30 jours ?⇒You know their order by heart. But do you know who has not come for 30 days?
absent, {0} jours⇒away, {0} days
venu hier⇒came yesterday
il y a {0} jours⇒{0} days ago
Personne n’annonce qu’il arrête de venir. Sans carte, vous le remarquez trop tard.⇒Nobody tells you they will stop coming. Without a card, you notice too late.
Prénoms d’exemple.⇒Example names.
Chaque semaine, une seule question⇒Every week, just one question
On compte les absents et on propose un cadeau. Vous répondez en un mot, on envoie les messages.⇒We count the missing customers and suggest a gift. You answer with one word, we send the messages.
15 habitués⇒15 regulars
ne sont pas venus depuis 30 jours.⇒have not come for 30 days.
On leur offre une boisson pour revenir ?⇒Shall we offer them a drink to come back?
C’est parti. Voici ce que Karim reçoit :⇒Done. Here is what Karim gets:
Bonjour Karim, ça fait longtemps ! Avec votre prochain menu, on vous offre une boisson.⇒Hello Karim, it has been a while! With your next meal, the drink is on us.
On s’occupe de l’installation⇒We do the setup
On passe chez vous⇒We come to you
On règle votre carte à vos couleurs, on pose le support et on montre à l’équipe.⇒We set up your card in your colours, place the counter stand and show your team.
Vos clients scannent⇒Your customers scan
La carte s’ouvre sans application. En caisse, un scan ajoute le tampon.⇒The card opens without an app. At the till, one scan adds the stamp.
Vous répondez OUI⇒You answer YES
Une question par semaine. Le reste, c’est nous.⇒One question a week. We do the rest.
On vous montre si ça marche vraiment⇒We show you if it really works
À chaque offre, quelques absents ne reçoivent rien. On compare les deux groupes : vous voyez qui serait revenu de toute façon, et qui est revenu grâce à vous.⇒With each offer, a few missing customers get nothing. We compare the two groups: you see who would have come back anyway, and who came back thanks to you.
12 revenus sur 48⇒12 of 48 came back
25 %⇒25%
1 revenu sur 12⇒1 of 12 came back
8 %⇒8%
Exemple de rapport. Vos chiffres viendront de vos propres clients.⇒Example report. Your numbers will come from your own customers.
Un prix, tout compris⇒One price, everything included
{0} €⇒€{0}
HT par mois⇒per month, excl. VAT
{0} jours d’essai, sans carte bancaire⇒{0}-day trial, no bank card
Installation et support de comptoir inclus⇒Setup and counter stand included
Clients et employés sans limite⇒Unlimited customers and employees
On envoie les messages pour vous⇒We send the messages for you
Vous arrêtez quand vous voulez⇒You stop when you want
Vos questions⇒Your questions
Mes clients doivent-ils installer une application ?⇒Do my customers have to install an app?
Non. Ils scannent le code sur le comptoir avec leur appareil photo. La carte s’ouvre tout de suite.⇒No. They scan the code on the counter with their camera. The card opens right away.
De quoi ai-je besoin ?⇒What do I need?
D’un téléphone pour scanner en caisse. On apporte le support du comptoir et on règle tout avec vous.⇒A phone to scan at the till. We bring the counter stand and set everything up with you.
Et si l’équipe oublie de scanner ?⇒What if the team forgets to scan?
On le voit. Si rien n’est scanné pendant trois jours, on vous appelle pour comprendre pourquoi.⇒We see it. If nothing is scanned for three days, we call you to understand why.
Est-ce qu’on peut tricher ?⇒Can people cheat?
C’est difficile. Le code change après chaque tampon, il faut attendre entre deux passages, et chaque tampon garde le nom de l’employé.⇒It is hard. The code changes after each stamp, there is a wait between two visits, and each stamp keeps the employee’s name.
À qui écrivez-vous ?⇒Who do you write to?
Seulement aux clients qui ont accepté de recevoir vos offres. Ils peuvent arrêter à tout moment.⇒Only customers who agreed to get your offers. They can stop at any time.
Comment j’arrête ?⇒How do I stop?
Vous nous le dites, et l’abonnement s’arrête à la fin du mois payé. Vous pouvez télécharger la liste de vos clients avant.⇒You tell us, and the subscription stops at the end of the paid month. You can download your customer list before that.
On passe vous voir ?⇒Shall we come and see you?
On cherche {0} restaurants pilotes{1}. Laissez votre numéro : on vous appelle, puis on vient avec votre carte déjà prête.⇒We are looking for {0} pilot restaurants{1}. Leave your number: we call you, then we come with your card already prepared.
Écrire sur WhatsApp⇒Write on WhatsApp
C’est noté, {0}.⇒Got it, {0}.
On vous appelle bientôt pour choisir un moment calme.⇒We will call you soon to choose a quiet moment.
merci⇒thank you
Votre prénom⇒Your first name
Ne pas remplir⇒Do not fill in
Être rappelé⇒Call me back
On utilise ces informations seulement pour vous rappeler.⇒We use this information only to call you back.
Descendez, le burger se construit⇒Scroll down, the burger builds itself
Informations⇒Information
Mentions légales⇒Legal notice
À compléter⇒To complete
Éditeur : {0}⇒Publisher: {0}
Adresse : {0}⇒Address: {0}
Immatriculation : {0}⇒Registration: {0}
Responsable de la publication : {0}⇒Publication director: {0}
Contact : {0}⇒Contact: {0}
Hébergeur : {0}⇒Host: {0}
Quand vous demandez à être rappelé, on garde le nom du restaurant, votre prénom, la ville et votre téléphone. On s’en sert seulement pour vous contacter au sujet de {0}.⇒When you ask to be called back, we keep the restaurant name, your first name, the city and your phone number. We use them only to contact you about {0}.
Pour les voir, les corriger ou les effacer, écrivez à {0}.⇒To see, correct or delete them, write to {0}.
Durée de conservation : {0}⇒How long we keep them: {0}
Texte provisoire : à faire relire par un juriste avant la mise en ligne.⇒Draft text: a lawyer must check it before it goes online.
Tout sélectionner⇒Select all
Non comptés : {0} sans accord pour les messages.⇒Not counted: {0} who did not agree to get messages.
{0} à prévenir⇒{0} to tell
Prévenir les bons clients⇒Tell the right customers
Choisissez un cas. Les bons clients sont déjà trouvés et le message est prêt.⇒Choose a case. The right customers are already found and the message is ready.
Part tout seul⇒Sent by itself
Touchez un prénom pour l’enlever. Notifications activées : {0} sur {1}. Les autres liront le message sur leur carte.⇒Touch a name to remove it. Notifications on: {0} of {1}. The others will read the message on their card.
Tous ces clients ont déjà reçu un message.⇒All these customers already got a message.
Personne pour l’instant.⇒Nobody for now.
Le cadeau d’anniversaire part déjà tout seul. Voir les anniversaires⇒The birthday gift is already sent by itself. See birthdays
Demander leur date d’anniversaire aux clients⇒Ask customers for their birthday
Envoyer à {0}⇒Send to {0}
Envoyer ce message tout seul ?⇒Send this message by itself?
Chaque jour à partir de 11 h, heure de Paris, les clients trouvés reçoivent ce message. Vous pouvez arrêter quand vous voulez.⇒Every day from 11 am, Paris time, the customers found get this message. You can stop when you want.
Oui, activer⇒Yes, turn on
Envoyer tout seul⇒Send by itself
Activé. Le même client ne le reçoit pas avant {0} jours.⇒On. The same customer does not get it again for {0} days.
Chaque jour, sans rien toucher⇒Every day, without touching anything
Arrêter l’envoi tout seul⇒Stop sending by itself
Activer l’envoi tout seul⇒Turn on sending by itself
Garder ce message pour les prochains envois⇒Keep this message for the next sendings
Écrire un autre message⇒Write another message
Pour ne pas déranger, un client reçoit au plus un message de cette page tous les 3 jours.⇒To avoid disturbing people, a customer gets at most one message from this page every 3 days.
Message envoyé à {0}.⇒Message sent to {0}.
{0} sur leur téléphone.⇒{0} on their phone.
Les autres le liront en ouvrant leur carte.⇒The others will read it when they open their card.
C’est activé : « {0} » part tout seul.⇒It is on: “{0}” is sent by itself.
C’est arrêté : « {0} » ne part plus tout seul.⇒It is off: “{0}” is no longer sent by itself.
Envoyer une notification prête⇒Send a ready notification
Régler l’envoi tout seul⇒Set sending by itself
C’est leur anniversaire cette semaine⇒Their birthday is this week
Joyeux anniversaire de la part de toute l’équipe !⇒Happy birthday from the whole team!
Un cadeau les attend⇒A gift is waiting
Ils ont gagné un cadeau et ne l’ont pas encore pris⇒They won a gift and have not taken it yet
Un cadeau vous attend ! Montrez votre carte à votre prochain passage.⇒A gift is waiting for you! Show your card on your next visit.
Presque au cadeau⇒Almost at the gift
Il leur manque 1 ou 2 tampons⇒They need 1 or 2 more stamps
Encore un petit effort : votre prochain cadeau est tout près !⇒Almost there: your next gift is very close!
Pas venus depuis 1 semaine⇒Not back for 1 week
Dernière visite il y a 7 à 14 jours⇒Last visit 7 to 14 days ago
Ça fait une semaine ! On vous garde une place, à très vite.⇒It has been a week! We are keeping a seat for you, see you soon.
Pas venus depuis 15 jours⇒Not back for 15 days
Dernière visite il y a 15 à 29 jours⇒Last visit 15 to 29 days ago
Ça fait un moment ! Passez nous voir, vos tampons vous attendent.⇒It has been a while! Come and see us, your stamps are waiting.
Pas venus depuis 1 mois ou plus⇒Not back for 1 month or more
Dernière visite il y a 30 jours ou plus⇒Last visit 30 days ago or more
Vous nous manquez ! Votre carte est toujours là, revenez nous voir.⇒We miss you! Your card is still here, come back and see us.
Venus une seule fois⇒Came only once
Une seule visite, il y a 3 à 29 jours⇒Only one visit, 3 to 29 days ago
Merci pour votre première visite ! Revenez ajouter un tampon à votre carte.⇒Thank you for your first visit! Come back to add a stamp to your card.
Carte créée, jamais venus⇒Card created, never came
Carte créée il y a 3 jours ou plus, aucun passage en caisse⇒Card created 3 days ago or more, no visit at the till
Votre carte est prête, avec un premier tampon offert. On vous attend !⇒Your card is ready, with a free first stamp. See you soon!
Vos meilleurs clients⇒Your best customers
8 visites ou plus, venus ces 30 derniers jours⇒8 visits or more, came in the last 30 days
Merci pour votre fidélité ! C’est un plaisir de vous voir si souvent.⇒Thank you for your loyalty! It is a pleasure to see you so often.
(prénom)⇒(first name)
Dire bonjour avec le prénom de chaque client⇒Say hello with each customer’s first name
Chaque client lit son propre prénom.⇒Each customer reads their own first name.
Ce fichier .zip ne peut pas être lu.⇒This .zip file cannot be read.
Aucun bouton français ou anglais trouvé dans ce fichier. Ajoutez le fichier .zip officiel, format SVG.⇒No French or English button found in this file. Add the official .zip file, SVG format.
Boutons {0} ajoutés : français et anglais.⇒{0} buttons added: French and English.
Bouton {0} ajouté : {1} seulement.⇒{0} button added: {1} only.
français⇒French
anglais⇒English
Google refuse cette clé. Créez une nouvelle clé JSON pour le compte de service.⇒Google refuses this key. Create a new JSON key for the service account.
Google ne répond pas. Vérifiez la connexion internet de ce PC.⇒Google does not answer. Check this PC’s internet connection.
Google a reconnu la clé, mais pas le droit. Activez « Google Wallet API » et ajoutez l’email du compte de service dans la console Wallet.⇒Google knows the key but does not allow it. Turn on “Google Wallet API” and add the service account’s email in the Wallet console.
Google a répondu {0}. Vérifiez l’Issuer ID.⇒Google answered {0}. Check the Issuer ID.
Google Wallet est prêt : la clé et l’Issuer ID marchent.⇒Google Wallet is ready: the key and the Issuer ID work.
Bouton officiel {0}⇒Official {0} button
Le client voit le bouton dans la langue de sa carte.⇒The customer sees the button in the language of their card.
{0} interdit de copier son bouton. {1} (format SVG), puis ajoutez ici le fichier .zip sans l’ouvrir. L’application choisit le français et l’anglais.⇒{0} does not allow copies of its button. {1} (SVG format), then add the .zip file here without opening it. The app picks French and English.
Fichier .zip ou .svg⇒.zip or .svg file
Ajouter les boutons⇒Add the buttons
Téléchargez-le sur la page d’Apple⇒Download it from Apple’s page
Téléchargez-le sur la page de Google⇒Download it from Google’s page
Tester avec Google maintenant⇒Test with Google now
Pays⇒Country
Chercher un pays⇒Search a country
Aucun pays trouvé.⇒No country found.
Pays du restaurant⇒Country of the restaurant
Le premier choix pour les numéros de téléphone⇒The first choice for phone numbers
Vos clients reviennent : {0} % étaient déjà venus.⇒Your customers come back: {0}% had already visited.
{0} nouvelles cartes : {1} de plus qu’avant.⇒{0} new cards: {1} more than before.
Moyenne {0}⇒Average {0}
Bonne nouvelle⇒Good news
À surveiller⇒To watch
À savoir⇒Good to know
Bravo, ça monte !⇒Well done, it’s going up!
Un peu plus calme qu’avant⇒A little quieter than before
C’est stable⇒Steady
Voici vos passages⇒Here are your visits
passages⇒visits
Clients différents⇒Different customers
Étaient déjà venus⇒Had already visited
Nouvelles cartes⇒New cards
Menus avec la carte⇒Meals with the card
{0} point{1}⇒{0} point{1}
menus⇒meals
menu offert⇒free meal
petit cadeau⇒small gift
Une erreur ? Touchez « Annuler » : la carte du client est corrigée tout de suite.⇒A mistake? Touch “Undo”: the customer’s card is corrected at once.
Voir toutes les actions⇒See all actions
Voir plus d’actions⇒See more actions
Votre carte s’ouvre…⇒Your card is opening…
Ouvrir ma carte⇒Open my card
Ce code a expiré⇒This code has expired
Demandez au restaurant d’afficher un nouveau code.⇒Ask the restaurant to show a new code.
La carte de {0} est prête⇒{0}’s card is ready
Test : un téléphone ne peut pas ouvrir cette adresse. Fermez la fenêtre noire et lancez start-online.cmd.⇒Test: a phone cannot open this address. Close the black window and start start-online.cmd.
{0} scanne ce code avec l’appareil photo de son téléphone. Sa carte s’ouvre toute seule, sans inscription.⇒{0} scans this code with their phone’s camera. Their card opens by itself, with no sign-up.
En attente du scan…⇒Waiting for the scan…
Vous pourrez montrer ce code plus tard, depuis la fiche de {0}.⇒You can show this code later, from {0}’s page.
C’est fait ! {0} a sa carte sur son téléphone.⇒Done! {0} has the card on their phone.
Ajouter un autre client⇒Add another customer
Voir la fiche de {0}⇒See {0}’s page
Carte pas encore ouverte⇒Card not opened yet
{0} n’a pas encore sa carte sur son téléphone.⇒{0} does not have the card on their phone yet.
Montrer le QR code⇒Show the QR code
QR code d’une nouvelle carte⇒QR code of a new card
start-online.cmd⇒start-online.cmd
Test réussi, {0} ! Les notifications marchent sur ce téléphone.⇒Test passed, {0}! Notifications work on this phone.
Envoyé. Regardez le téléphone : la notification arrive en quelques secondes.⇒Sent. Look at the phone: the notification arrives in a few seconds.
Ce téléphone n’accepte plus les notifications. Ouvrez sa carte et activez-les de nouveau.⇒This phone no longer accepts notifications. Open its card and turn them on again.
Refusé ({0}). Sur le téléphone, arrêtez les notifications, puis activez-les de nouveau.⇒Refused ({0}). On the phone, stop notifications, then turn them on again.
Pas envoyé ({0}). Vérifiez la connexion internet de ce PC, le VPN et l’antivirus.⇒Not sent ({0}). Check this PC’s internet connection, VPN and antivirus.
Notifications⇒Notifications
1. Adresse du site : {0}⇒1. Site address: {0}
bonne⇒good
pas encore bonne⇒not good yet
Avec⇒With
, aucun téléphone ne peut recevoir de notification. Les téléphones demandent une adresse https.⇒, no phone can get notifications. Phones need an https address.
Fermez la fenêtre noire et lancez⇒Close the black window and start
Sur ce PC seulement, vous pouvez déjà essayer : ouvrez la carte d’un client dans Chrome à l’adresse http://localhost.⇒On this PC only, you can already try: open a customer’s card in Chrome at the http://localhost address.
2. Téléphones prêts : {0}⇒2. Phones ready: {0}
Envoyer un test⇒Send a test
Personne ne peut encore recevoir de notification. Un message envoyé maintenant apparaît seulement sur la carte.⇒Nobody can get notifications yet. A message sent now appears only on the card.
Sur le téléphone, ouvrez la carte.⇒On the phone, open the card.
iPhone : ajoutez-la d’abord à l’écran d’accueil et ouvrez-la avec son icône.⇒iPhone: first add it to the Home Screen and open it with its icon.
Touchez « Recevoir les notifications », puis « Autoriser ».⇒Touch “Get notifications”, then “Allow”.
Vérifier de nouveau⇒Check again
3. Derniers envois⇒3. Last sends
Accepté⇒Accepted
Refusé ({0})⇒Refused ({0})
« Accepté » mais rien sur l’écran ? Regardez le mode Ne pas déranger et les réglages de notification du téléphone.⇒“Accepted” but nothing on the screen? Check Do Not Disturb and the phone’s notification settings.
Rien depuis le démarrage.⇒Nothing since the start.
Tester les notifications⇒Test notifications
Stats⇒Stats
Actif⇒On
En attente⇒On hold
Arrêté⇒Off
Votre compte :⇒Your account:
Au total⇒In total
Total⇒Total
responsable⇒owner
responsables⇒owners
nouveau responsable⇒new owner
nouveaux responsables⇒new owners
nouveau client⇒new customer
nouveaux clients⇒new customers
clients⇒customers
tampons⇒stamps
Responsables⇒Owners
Tous les restaurants⇒All restaurants
État des restaurants⇒State of the restaurants
État⇒State
État de {0}⇒State of {0}
État du restaurant⇒State of the restaurant
Tout marche.⇒Everything works.
Activer {0} ?⇒Turn {0} on?
Mettre {0} en attente ?⇒Put {0} on hold?
Arrêter {0} ?⇒Turn {0} off?
La caisse, les cartes et l’espace du responsable marchent de nouveau.⇒The till, the cards and the owner’s page work again.
Le responsable peut regarder ses chiffres, mais rien changer. La caisse, les nouvelles cartes et les messages sont arrêtés. Les tampons sont gardés.⇒The owner can look at the numbers but change nothing. The till, new cards and messages are stopped. Stamps are kept.
L’espace du responsable et la caisse sont fermés. Les nouvelles cartes et les messages sont arrêtés. Les tampons sont gardés.⇒The owner’s page and the till are closed. New cards and messages are stopped. Stamps are kept.
est actif.⇒is on.
est en attente.⇒is on hold.
est arrêté.⇒is off.
Choisissez un état.⇒Choose a state.
{0} en 7 jours⇒{0} in 7 days
Enlever les filtres⇒Remove the filters
Pages et boutons⇒Pages and buttons
Préférez « Arrêté » si le restaurant peut revenir.⇒Choose “Off” instead if the restaurant may come back.
On compte aussi les pages ouvertes et les boutons touchés, seulement en total, sans savoir qui.⇒We also count opened pages and touched buttons, only as totals, without knowing who.
Compte en attente⇒Account on hold
Compte arrêté⇒Account off
Ce compte est en attente. Contactez votre conseiller pour le réactiver. Les cartes de vos clients sont gardées.⇒This account is on hold. Contact your adviser to turn it on again. Your customers’ cards are kept.
Ce compte est arrêté. Contactez votre conseiller pour le réactiver. Les cartes de vos clients sont gardées.⇒This account is off. Contact your adviser to turn it on again. Your customers’ cards are kept.
Vous pouvez tout regarder, mais rien changer. La caisse est fermée. Contactez votre conseiller pour réactiver le compte.⇒You can look at everything but change nothing. The till is closed. Contact your adviser to turn the account on again.
La carte de fidélité est en pause pour le moment. Vos tampons sont gardés.⇒The loyalty card is paused for now. Your stamps are kept.
Pages et boutons les plus utilisés⇒Most used pages and buttons
Qui⇒Who
Restaurant⇒Restaurant
Voir⇒Show
page ouverte⇒page opened
pages ouvertes⇒pages opened
bouton touché⇒button touched
boutons touchés⇒buttons touched
Depuis le {0}. {1}, {2}.⇒Since {0}. {1}, {2}.
Pages les plus visitées⇒Most visited pages
Boutons les plus utilisés⇒Most used buttons
Voir les {0} suivants⇒Show the next {0}
Jamais utilisés ({0})⇒Never used ({0})
On compte seulement des totaux : on ne sait jamais qui a touché quoi.⇒Only totals are counted: we never know who touched what.
Fiche d’un client⇒A customer’s page
Ma carte⇒My card
Inscription⇒Sign-up
OUI : lancer l’offre⇒YES: start the offer
Annuler une action⇒Undo an action
Créer la carte d’un client⇒Create a customer’s card
Enregistrer la fiche d’un client⇒Save a customer’s page
Supprimer un client⇒Delete a customer
Chercher un client⇒Search a customer
Filtrer les clients⇒Filter customers
Télécharger la liste des clients⇒Download the customer list
Filtre mois, semaine, jour⇒Filter month, week, day
Changer la période de l’analyse⇒Change the analysis period
Envoyer un message⇒Send a message
Changer le cadeau d’anniversaire⇒Change the birthday gift
Arrêter une offre⇒Stop an offer
Modifier un cadeau⇒Change a gift
Supprimer un cadeau⇒Delete a gift
Nouveau code d’un employé⇒New code for an employee
Modifier un employé⇒Change an employee
Enregistrer les avis Google⇒Save Google reviews
Enregistrer les réglages⇒Save the settings
Créer ma carte⇒Create my card
Donner son anniversaire⇒Give their birthday
Anniversaire : plus tard⇒Birthday: later
Donner un avis Google⇒Leave a Google review
Avis Google : non merci⇒Google review: no thanks
Accepter ou refuser les offres⇒Accept or refuse offers
Supprimer sa carte⇒Delete their card
Ouvrir « Gérer »⇒Open “Manage”
Appeler un client⇒Call a customer
Message tout prêt⇒Ready-made message
Demander les anniversaires⇒Ask for birthdays
Et offrir un cadeau ce jour-là⇒And give a gift on that day
Anniversaires⇒Birthdays
Anniversaire⇒Birthday
Anniversaire (facultatif)⇒Birthday (optional)
Cadeau d’anniversaire⇒Birthday gift
Si vous donnez votre anniversaire, {0} garde seulement le jour et le mois, pour vous offrir un cadeau. Vous pouvez effacer cette date depuis votre carte.⇒If you give your birthday, {0} keeps only the day and the month, to offer you a gift. You can erase this date from your card.
Choisissez un jour et un mois.⇒Choose a day and a month.
Votre date est déjà enregistrée.⇒Your date is already saved.
Vous avez déjà demandé à tous vos clients cette semaine.⇒You already asked all your customers this week.
{0}, quel jour est votre anniversaire ? {1} vous offre {2} ce jour-là. Touchez pour répondre.⇒{0}, when is your birthday? {1} gives you {2} on that day. Touch to answer.
Joyeux anniversaire {0} ! Votre cadeau : {1}, avec un menu, jusqu’au {2}.⇒Happy birthday {0}! Your gift: {1}, with a meal, until {2}.
Joyeux anniversaire !⇒Happy birthday!
Votre anniversaire⇒Your birthday
Donnez votre date : {0} vous offre {1} ce jour-là.⇒Give your date: {0} gives you {1} on that day.
Ajouter mon anniversaire⇒Add my birthday
Quel jour est votre anniversaire ?⇒When is your birthday?
{0} vous offre {1} ce jour-là.⇒{0} gives you {1} on that day.
Plus tard⇒Later
Seulement le jour et le mois. Vous pouvez effacer cette date quand vous voulez.⇒Only the day and the month. You can erase this date whenever you want.
Merci {0} !⇒Thank you {0}!
D’accord⇒OK
Votre anniversaire : {0}.⇒Your birthday: {0}.
Effacer cette date⇒Erase this date
Modifier le prénom, le téléphone ou l’anniversaire⇒Change the first name, phone or birthday
dates connues⇒dates known
date connue⇒date known
clients sans date⇒customers without a date
client sans date⇒customer without a date
Demander à {0} ?⇒Ask {0}?
Demander à {0}⇒Ask {0}
Cadeau le jour de l’anniversaire : {gift}.{0}⇒Gift on the birthday: {gift}.{0}
Oui, demander⇒Yes, ask
Demander leur date aux clients⇒Ask customers for their date
Quel cadeau leur offrir ce jour-là ?⇒Which gift do they get on that day?
Le client reçoit ceci, puis il choisit son jour et son mois sur sa carte :⇒The customer gets this, then chooses the day and month on their card:
C’est demandé⇒You have asked
{0} {1} pas encore répondu. Vous pourrez redemander {2} jours après la dernière demande.⇒{0} {1} not answered yet. You can ask again {2} days after the last request.
n’ont⇒have
n’a⇒has
Vous avez toutes les dates⇒You have every date
Les nouveaux clients peuvent aussi donner leur date sur leur carte.⇒New customers can also give their date on their card.
Offert avec un menu. Laissez vide pour arrêter.⇒Given with a meal. Leave empty to stop.
Cadeau à donner maintenant⇒Gift to give now
Anniversaire le {0}⇒Birthday on {0}
Dans les 30 prochains jours⇒In the next 30 days
 · date donnée trop tard, cadeau l’an prochain⇒ · date given too late, gift next year
Comment ça marche ?⇒How does it work?
Le client donne son jour et son mois, une seule fois.⇒The customer gives their day and month, only once.
Le jour de son anniversaire, il reçoit un message et le cadeau apparaît sur sa carte.⇒On their birthday, they get a message and the gift appears on their card.
En caisse, touchez « Anniversaire : donner ». Le cadeau reste {0} jours, une fois par an.⇒At the till, touch “Birthday: give”. The gift stays {0} days, once a year.
Contre la triche, la date doit être donnée au moins {0} jours avant. Pour un client que vous connaissez, entrez-la vous-même dans sa fiche : elle compte tout de suite.⇒Against cheating, the date must be given at least {0} days before. For a customer you know, enter it yourself on their page: it counts at once.
C’est noté : {0}. {1}⇒Saved: {0}. {1}
Votre cadeau ce jour-là : {0}.⇒Your gift on that day: {0}.
Ils⇒They
Il⇒They
Votre premier cadeau sera pour votre anniversaire suivant.⇒Your first gift will be for your next birthday after that.
Les cadeaux d’anniversaire sont arrêtés.⇒Birthday gifts are stopped.
Demande faite à {0}. Les notifications sont en train de partir.⇒Request sent to {0}. The notifications are on their way.
Demande faite à {0}. {1}{2}⇒Request sent to {0}. {1}{2}
{0} {1} la question en ouvrant {2} carte.⇒{0} {1} the question when opening {2} card.
verront⇒will see
verra⇒will see
Créer sa carte pour lui⇒Create their card for them
Trouver un client⇒Find a customer
Voir ses tampons, les corriger⇒See or correct their stamps
À un client ou à tous⇒To one customer or to all
Changer les cadeaux⇒Change the gifts
Ce que les clients gagnent⇒What customers win
Annuler une erreur⇒Undo a mistake
Un tampon donné par erreur⇒A stamp given by mistake
Imprimer l’affiche⇒Print the poster
Le code à poser au comptoir⇒The code to put on the counter
Que voulez-vous faire ?⇒What do you want to do?
Voir l’analyse complète⇒See the full analysis
Taille du texte⇒Text size
Texte normal⇒Normal text
Texte plus grand⇒Bigger text
Viennent moins⇒Coming less often
Ne viennent plus⇒No longer coming
Pas encore habitués⇒Not regulars yet
Télécharger toute la liste (Excel)⇒Download the full list (Excel)
Écrire à {0}⇒Write to {0}
Appeler⇒Call
Modifier le prénom ou le téléphone⇒Change the first name or phone
Ajouter ou retirer des tampons⇒Add or remove stamps
Bonjour {prénom} !⇒Hello {name}!
1. À qui ?⇒1. To whom?
2. Votre message⇒2. Your message
caractères.⇒characters left.
Boisson offerte⇒Free drink
Nouveau au menu cette semaine : venez goûter !⇒New on the menu this week: come and taste it!
Nouveau plat⇒New dish
Nous serons fermés demain. À très vite !⇒We are closed tomorrow. See you soon!
Fermeture⇒Closed
3. Le client verra ceci⇒3. The customer will see this
1. Scannez ce code avec le téléphone de l’employé.⇒1. Scan this code with the employee’s phone.
2. L’employé entre son prénom et son code.⇒2. The employee enters their first name and code.
Ou tapez cette adresse :⇒Or type this address:
Ouvrir la caisse sur cet appareil⇒Open the till on this device
Inviter les clients à donner un avis⇒Invite customers to leave a review
Pour voir vos ventes avec la carte⇒To see your sales with the card
Un client est absent après combien de jours ?⇒A customer is absent after how many days?
Nous vous proposons alors de le faire revenir⇒We then suggest how to bring them back
Minutes à attendre entre deux tampons⇒Minutes to wait between two stamps
Un client ne peut pas être tamponné deux fois de suite⇒A customer cannot be stamped twice in a row
Au-delà, la caisse refuse et vous êtes prévenu⇒Above this, the till refuses and you are told
Imprimez-la et posez-la sur le comptoir. Les clients scannent le code pour créer leur carte.⇒Print it and put it on the counter. Customers scan the code to create their card.
Voir vos offres⇒See your offers
Qui est revenu, combien⇒Who came back, how many
Je confirme.⇒I confirm.
Votre carte {0}⇒Your {0} card
Un tampon offert tout de suite. {0}Au {1}e : {2} offert.⇒One free stamp right away. {0}Stamp {1}: {2} for free.
Au {0}e : {1}. ⇒Stamp {0}: {1}. 
Prénom⇒First name
Téléphone⇒Phone
J’accepte de recevoir les offres de {0} par message (facultatif).⇒I agree to receive offers from {0} by message (optional).
Voir ma carte⇒See my card
Vos données⇒Your data
Ajouter à Apple Wallet⇒Add to Apple Wallet
Ajouter à Google Wallet⇒Add to Google Wallet
Toujours dans votre téléphone⇒Always on your phone
Votre carte et les messages de {0}, sans application à installer.⇒Your card and messages from {0}, with no app to install.
Que pensez-vous de {0} ?⇒What do you think of {0}?
Donnez votre avis sur Google, en bien ou en mal. Il aide le restaurant et les autres clients.⇒Leave a Google review, good or bad. It helps the restaurant and other customers.
Donner mon avis⇒Write a review
Non merci⇒No thanks
Offre pour vous⇒An offer for you
{0} vous écrit⇒A message from {0}
Retourner la carte⇒Turn the card over
sur {0}⇒of {0}
Voir mes tampons⇒See my stamps
Mes tampons⇒My stamps
{0} : {1} offert⇒{0}: free {1}
{0} : {1}⇒{0}: {1}
Voir mon burger⇒See my burger
Montrez ce code en caisse⇒Show this code at the till
ou donnez le numéro⇒or give the number
Vos cadeaux sur votre écran⇒Your gifts on your screen
Bravo {0} ! Vous avez gagné {1}.⇒Well done {0}! You won {1}.
maintenant⇒now
{0} vous prévient quand un cadeau vous attend et vous envoie ses offres. Vous arrêtez quand vous voulez.⇒{0} tells you when a gift is waiting and sends you its offers. Stop whenever you want.
Dans Safari, touchez Partager (dans le menu ••• sur les iPhone récents).⇒In Safari, tap Share (inside the ••• menu on recent iPhones).
Choisissez « Sur l’écran d’accueil ».⇒Choose “Add to Home Screen”.
Ouvrez la carte avec sa nouvelle icône, puis activez les notifications.⇒Open the card from its new icon, then turn on notifications.
Recevoir les notifications⇒Get notifications
C’est activé. Une première notification arrive.⇒It’s on. Your first notification is on its way.
Pas de connexion. Donnez votre numéro de carte en caisse.⇒No connection. Give your card number at the till.
Mes données et mes offres⇒My data and my offers
Les notifications sont activées.⇒Notifications are on.
Arrêter les notifications⇒Turn off notifications
Supprimer votre carte ?⇒Delete your card?
Vos tampons, vos cadeaux et votre numéro seront effacés. C’est définitif.⇒Your stamps, gifts and number will be erased. This cannot be undone.
Supprimer⇒Delete
Supprimer ma carte⇒Delete my card
Mettre la carte sur ce téléphone⇒Put the card on this phone
Elle ne marchera plus sur l’ancien téléphone.⇒It will stop working on the old phone.
Mettre ma carte ici⇒Put my card here
{0} garde votre prénom, votre numéro de téléphone et vos passages pour gérer votre carte. Les offres par message sont envoyées seulement si vous les acceptez.⇒{0} keeps your first name, phone number and visits to run your card. Offers by message are sent only if you accept them.
Si vous activez les notifications, {0} garde aussi l’adresse technique de votre téléphone chez Apple, Google, Microsoft ou Mozilla, qui les transmettent. Elle est effacée quand vous les arrêtez.⇒If you turn on notifications, {0} also keeps your phone’s technical address at Apple, Google, Microsoft or Mozilla, who deliver them. It is erased when you turn them off.
Si vous ajoutez la carte à Apple Wallet ou Google Wallet, Apple ou Google transmet ses mises à jour. Google reçoit aussi votre prénom, votre numéro de carte et vos tampons. Si vous supprimez votre carte ici, retirez-la aussi de Wallet.⇒If you add the card to Apple Wallet or Google Wallet, Apple or Google delivers its updates. Google also receives your first name, card number and stamps. If you delete your card here, remove it from Wallet too.
Depuis votre carte, vous pouvez arrêter les offres ou supprimer la carte à tout moment.⇒From your card, you can stop the offers or delete the card at any time.
Texte provisoire : à compléter avec un juriste avant l’ouverture au public.⇒Draft text: to be completed with a lawyer before opening to the public.
Se connecter⇒Log in
Caisse⇒Till
Se déconnecter ?⇒Log out?
{0}, il faudra votre code pour revenir à la caisse.⇒{0}, you will need your code to come back to the till.
Il faudra votre e-mail et votre mot de passe pour revenir.⇒You will need your email and password to come back.
Il faudra votre mot de passe pour revenir.⇒You will need your password to come back.
Ouvrir la caméra⇒Open the camera
Numéro de carte ou téléphone⇒Card number or phone
Chercher⇒Search
Menu⇒Menu
Annuler cette action ?⇒Undo this action?
{0}{1} pour {2}, {3}. La carte du client sera corrigée.⇒{0}{1} for {2}, {3}. The customer’s card will be corrected.
Oui, annuler⇒Yes, undo
Annuler⇒Undo
Rien pour l’instant.⇒Nothing yet.
Voir l’équipe⇒See the team
Pour bien démarrer⇒Getting started
{0} pas {1} depuis {2} jours⇒{0} not come for {2} days
On leur offre {0} pour les faire revenir ? {1}⇒Offer them {0} to bring them back? {1}
Offrir {gift} ?⇒Offer {gift}?
L’offre part pour {0} qui {1} vos messages.{2}⇒The offer goes to {0} who {1} your messages.{2}
Oui, lancer⇒Yes, send it
OUI⇒YES
Changer le cadeau ou lire le message⇒Change the gift or read the message
Cadeau pour cette fois⇒Gift for this time
Exemple : {0}⇒Example: {0}
Votre offre est lancée depuis le {0}. {1} Prochaine question le {2}.⇒Your offer has been running since {0}. {1} Next question on {2}.
Rien à faire cette semaine⇒Nothing to do this week
Aujourd’hui⇒Today
Ce mois-ci⇒This month
Cette semaine⇒This week
Mois⇒Month
Semaine⇒Week
Depuis le {0}⇒Since {0}
Un plat du jour, une soirée, une fermeture : choisissez les clients et écrivez.⇒A dish of the day, an event, a closing: choose the customers and write.
Écrire un message⇒Write a message
Dernières actions⇒Latest actions
Tout voir⇒See all
Retour à l’accueil⇒Back to home
Pas encore de comparaison⇒No comparison yet
Voir les chiffres⇒See the numbers
Date⇒Date
Passages⇒Visits
Vos chiffres arrivent bientôt⇒Your numbers are coming soon
L’analyse se remplit toute seule dès les premiers scans en caisse.⇒The analysis fills itself from the first scans at the till.
À retenir⇒Worth knowing
de ventes avec la carte, environ⇒in sales with the card, roughly
Indiquez le prix moyen d’un menu⇒Enter the average price of a meal
pour voir le montant des ventes.⇒to see the amount of sales.
Sans message⇒No message
{0} revenu{1} sur {2}⇒{0} of {2} came back
Toutes vos offres depuis le début. Retour compté dans les {0} jours.⇒All your offers since the start. A return counts within {0} days.
Avec un message⇒With a message
Aucune offre envoyée pour l’instant. Répondez OUI sur l’accueil quand on vous le propose.⇒No offer sent yet. Answer YES on the home page when it asks you.
Est-ce que vos clients reviennent ?⇒Are your customers coming back?
passages{0}⇒visits{0}
clients différents{0}⇒different customers{0}
étaient déjà venus⇒had come before
{0} sur {1}⇒{0} of {1}
nouvelles cartes{0}⇒new cards{0}
Quand viennent-ils ?⇒When do they come?
Passages des {0} dernières semaines. Plus la case est foncée, plus il y a de monde.⇒Visits in the last {0} weeks. The darker the box, the busier it is.
Jour⇒Day
Où en sont vos clients ?⇒Where do your customers stand?
{0} au total, situation d’aujourd’hui.⇒{0} in total, as of today.
Est-ce que la carte rapporte ?⇒Does the card pay off?
menus vendus avec la carte⇒meals sold with the card
menus offerts⇒free meals
petits cadeaux⇒small gifts
Est-ce que vos offres font revenir ?⇒Do your offers bring people back?
Analyse⇒Analysis
Période⇒Period
tampon{0}⇒stamp{0}
Aucun client ici.⇒No customer here.
Les {0} plus récents sur {1}. Utilisez la recherche pour trouver les autres.⇒The {0} most recent of {1}. Use the search to find the others.
Clients⇒Customers
Ajouter un client⇒Add a customer
Prénom, téléphone ou numéro de carte⇒First name, phone or card number
Groupes⇒Groups
Tous⇒All
Retour aux clients⇒Back to customers
visite{0}⇒visit{0}
Groupe⇒Group
Numéro de carte⇒Card number
Client depuis⇒Customer since
Accepte les offres⇒Accepts offers
Notifications sur son téléphone⇒Notifications on their phone
Gérer⇒Manage
Enregistrer⇒Save
Action⇒Action
Ajouter⇒Add
Retirer⇒Remove
Nombre⇒Number
Raison⇒Reason
Oubli en caisse⇒Forgotten at the till
Corriger⇒Correct
Mettre la carte sur un téléphone ?⇒Put the card on a phone?
Le client scannera un code. Sa carte ne marchera plus sur son ancien téléphone.⇒The customer will scan a code. The card will stop working on the old phone.
Afficher le code⇒Show the code
Mettre la carte sur un téléphone⇒Put the card on a phone
Supprimer {0} ?⇒Delete {0}?
Sa carte, {0} et son numéro seront effacés. C’est définitif.⇒The card, {0} and the phone number will be erased. This cannot be undone.
Supprimer ce client⇒Delete this customer
Historique⇒History
Le client a dit oui pour recevoir les offres de {0} par message. Ne cochez pas sans son accord.⇒The customer said yes to offers from {0} by message. Do not tick without their agreement.
Utile pour quelqu’un qui n’arrive pas à scanner. Il reçoit son premier tampon.⇒Useful for someone who cannot scan. They get their first stamp.
Créer la carte⇒Create the card
Retour à {0}⇒Back to {0}
Mettre la carte sur le téléphone⇒Put the card on the phone
{0} scanne ce code avec l’appareil photo. Il marche une seule fois, pendant 10 minutes.⇒{0} scans this code with the camera. It works once, for 10 minutes.
Envoyer à {count} ?⇒Send to {count}?
« {full} »{0}⇒“{full}”{0}
Envoyer⇒Send
Prénom ou téléphone⇒First name or phone
Aucun client trouvé.⇒No customer found.
Message⇒Message
Ce soir, une boisson offerte avec chaque menu !⇒Tonight, a free drink with every meal!
Encore⇒You have
caractères. Écrivez {prénom} pour mettre le prénom du client.⇒characters left. Type {name} to add the customer’s first name.
Aperçu⇒Preview
Votre message⇒Your message
ces clients⇒these customers
Le message reste {0} jours sur la carte du client. Il arrive aussi en notification s’il les a activées. Le client peut lire, mais pas répondre.⇒The message stays on the customer’s card for {0} days. It also arrives as a notification if they turned them on. Customers can read, but not reply.
Aucun client pour l’instant⇒No customers yet
Vos clients apparaissent ici dès qu’ils créent leur carte.⇒Your customers appear here as soon as they create their card.
Messages envoyés⇒Messages sent
Écrire à vos clients⇒Write to your customers
Lancer l’offre de la semaine⇒Send this week’s offer
Lancée le {0}⇒Sent on {0}
Clients revenus⇒Customers who came back
Cadeaux utilisés⇒Gifts used
Aucune offre pour l’instant.⇒No offers yet.
Vos offres⇒Your offers
Tampon⇒Stamp
Cadeau⇒Gift
Ce cadeau disparaîtra de toutes les cartes. Les clients qui l’attendent ne le recevront plus.⇒This gift will disappear from every card. Customers waiting for it will no longer get it.
Supprimer ce cadeau⇒Delete this gift
Ajouter un cadeau⇒Add a gift
un dessert⇒a dessert
Retour aux réglages⇒Back to settings
Cadeaux de la carte⇒Gifts on the card
{0} petits cadeaux au maximum, puis le grand au {1}e tampon.⇒Up to {0} small gifts, then the big one at stamp {1}.
Grand cadeau : menu offert⇒Big gift: free meal
Code de {0} :⇒Code for {0}:
Notez-le maintenant. Il ne sera plus affiché.⇒Write it down now. It will not be shown again.
data-confirm="Bloquer l’accès de {0} ?" data-text="{1} ne pourra plus ajouter de tampons. Vous pourrez réactiver l’accès plus tard." data-yes="Bloquer"⇒data-confirm="Block access for {0}?" data-text="{1} will no longer be able to add stamps. You can allow access again later." data-yes="Block"
Renommer⇒Rename
Donner un nouveau code à {0} ?⇒Give {0} a new code?
L’ancien code ne marchera plus et {0} devra se reconnecter.⇒The old code will stop working and {0} will have to log in again.
Nouveau code⇒New code
Donner un nouveau code⇒Give a new code
Ses tampons restent dans l’historique, mais sans son nom. Pour garder son nom, bloquez plutôt l’accès.⇒Their stamps stay in the history, but without their name. To keep the name, block access instead.
Équipe⇒Team
Ouvrir la caisse⇒Open the till
Sur le téléphone de l’employé, ouvrez cette adresse, puis entrez son prénom et son code :⇒On the employee’s phone, open this address, then enter their first name and code:
« Sans scan » : tampons ajoutés en tapant le numéro de carte. Beaucoup de tampons sans scan méritent une question.⇒“No scan”: stamps added by typing the card number. Many stamps without a scan are worth a question.
Ajouter un employé⇒Add an employee
Réglages⇒Settings
Affiche du comptoir⇒Counter poster
Avis Google⇒Google reviews
Votre carte⇒Your card
Nom du restaurant⇒Restaurant name
Cadeau proposé pour faire revenir un absent⇒Gift offered to bring someone back
Couleur⇒Colour
Pour l’analyse⇒For the analysis
Prix moyen d’un menu, en euros (facultatif)⇒Average price of a meal, in euros (optional)
Contre la triche⇒Against cheating
Tampons par employé et par jour, au maximum⇒Maximum stamps per employee per day
Changer le mot de passe⇒Change the password
Mot de passe actuel⇒Current password
Nouveau mot de passe (10 caractères ou plus)⇒New password (10 characters or more)
Changer⇒Change
Se déconnecter⇒Log out
Tester le lien⇒Test the link
. Videz le lien pour arrêter les invitations.⇒. Empty the link to stop the invitations.
Après quelques visites, la carte invite le client à donner son avis sur Google. Une seule fois, 2 heures après son passage.⇒After a few visits, the card invites the customer to leave a Google review. Only once, 2 hours after their visit.
Lien pour laisser un avis⇒Link to leave a review
https://g.page/r/…/review⇒https://g.page/r/…/review
Inviter après combien de visites ?⇒Invite after how many visits?
Où trouver le lien ?⇒Where do I find the link?
Sur Google, ouvrez la fiche de votre restaurant avec votre compte.⇒On Google, open your restaurant’s profile with your account.
Touchez « Lire les avis », puis « Obtenir plus d’avis ».⇒Tap “Read reviews”, then “Get more reviews”.
Copiez le lien et collez-le ici.⇒Copy the link and paste it here.
Règles de Google : n’offrez rien contre un avis, et ne demandez pas seulement aux clients contents. C’est pourquoi l’invitation part à tous les clients, sans cadeau.⇒Google’s rules: offer nothing in exchange for a review, and do not ask only happy customers. That is why every customer is invited, with no gift.
Adresse de test : elle marche seulement chez vous. Réglez BASE_URL avant d’imprimer.⇒Test address: it only works at your place. Set BASE_URL before printing.
Au {0}e :⇒Stamp {0}:
Imprimez cette page (Ctrl + P) et posez-la sur le comptoir.⇒Print this page (Ctrl + P) and put it on the counter.
Scannez et recevez votre premier tampon⇒Scan and get your first stamp
{0}Au {1}e :⇒{0}Stamp {1}:
{0} offert⇒free {0}
{0} %⇒{0}%
Rouge braise⇒Ember red
Orange brûlé⇒Burnt orange
Vert bouteille⇒Bottle green
Bleu⇒Blue
Aubergine⇒Aubergine
Charbon⇒Charcoal
Carte {0}⇒{0} card
{0}, avec un menu, jusqu’au {1}⇒{0}, with a meal, until {1}
Vous recevez les offres par message.⇒You receive offers by message.
Vous ne recevez pas d’offres par message.⇒You do not receive offers by message.
Ne plus recevoir d’offres⇒Stop receiving offers
Recevoir les offres⇒Receive offers
Retrouver ma carte⇒Get my card back
Caisse {0}⇒{0} till
Nouvelle carte⇒New card
Cadeau donné⇒Gift given
Menu offert⇒Free meal
Offre utilisée⇒Offer used
Nouveau téléphone⇒New phone
Correction⇒Correction
Accueil⇒Home
Carte supprimée⇒Deleted card
Responsable⇒Owner
 · sans scan⇒ · no scan
 · Wallet⇒ · Wallet
 · annulé⇒ · undone
habitués ne sont⇒regulars have
habitué n’est⇒regular has
venus⇒come
venu⇒come
acceptent⇒accept
accepte⇒accepts
{0} sur {1} acceptent vos messages.⇒{0} of {1} accept your messages.
 Environ un sur cinq ne recevra rien, pour mesurer le vrai résultat.⇒ About one in five will get nothing, to measure the real result.
{0} à envoyer encore.⇒{0} still to send.
habitué absent⇒missing regular
habitués absents⇒missing regulars
{0}, mais aucun à contacter : ils n’acceptent pas les messages ou ont reçu une offre ce mois-ci.⇒{0}, but nobody to contact: they do not accept messages or already got an offer this month.
Tous vos habitués sont venus récemment.⇒All your regulars came recently.
clients venus⇒customers came
client venu⇒customer came
menus tamponnés⇒meals stamped
menu tamponné⇒meal stamped
nouvelles cartes⇒new cards
nouvelle carte⇒new card
cadeaux donnés⇒gifts given
cadeau donné⇒gift given
Habitués⇒Regulars
Venus au moins 2 jours, et récemment⇒Came on at least 2 days, and recently
Des habitués qu’on voit moins⇒Regulars you see less often
Des habitués absents depuis longtemps⇒Regulars gone for a long time
Une seule visite, ou aucune⇒One visit, or none
Avant : {0}⇒Before: {0}
Comme avant⇒Same as before
{0}{1} % par rapport à avant⇒{0}{1}% compared with before
Du {0} au {1}⇒{0} to {1}
Passages par jour⇒Visits per day
Passages par semaine⇒Visits per week
Calcul : {0} menus × {1}. Une partie de ces clients serait venue sans la carte.⇒Calculation: {0} meals × {1}. Some of these customers would have come without the card.
C’est encore trop tôt pour conclure : il faut au moins 10 clients sans message pour comparer.⇒Too early to tell: at least 10 customers without a message are needed to compare.
client revenu⇒returning customer
clients revenus⇒returning customers
, soit au moins {0} de ventes en plus⇒, at least {0} in extra sales
Environ {0} grâce à vos messages{1}.⇒About {0} thanks to your messages{1}.
Venu le {0} · {1}⇒Last came {0} · {1}
Pas encore venu⇒Has not come yet
Oui⇒Yes
Non⇒No
oui⇒yes
non⇒no
Activées⇒On
 Il est tard : les téléphones peuvent sonner.⇒ It is late: phones may ring.
 · notifications activées⇒ · notifications on
Un seul client⇒One customer
Arrêter l’envoi ?⇒Stop sending?
Supprimer cette offre ?⇒Delete this offer?
{0} ne {1} pas. Les clients déjà contactés gardent leur offre.⇒{0} will not be sent. Customers already contacted keep their offer.
Aucun message n’est parti. L’offre disparaîtra des cartes.⇒No message was sent. The offer will disappear from the cards.
Arrêter⇒Stop
Arrêter l’envoi⇒Stop sending
Supprimer cette offre⇒Delete this offer
 · {0} sans scan⇒ · {0} without a scan
{0} aujourd’hui · {1} en 7 jours{2}⇒{0} today · {1} in 7 days{2}
Accès bloqué⇒Access blocked
Bloquer l’accès⇒Block access
Réactiver⇒Allow again
clients invités⇒customers invited
client invité⇒customer invited
ont ouvert Google⇒opened Google
a ouvert Google⇒opened Google
Matin⇒Morning
Midi⇒Lunch
Après-midi⇒Afternoon
Soir⇒Evening
Nuit⇒Night
lundi⇒Monday
mardi⇒Tuesday
mercredi⇒Wednesday
jeudi⇒Thursday
vendredi⇒Friday
samedi⇒Saturday
dimanche⇒Sunday
7 jours⇒7 days
30 jours⇒30 days
12 semaines⇒12 weeks
6 h–11 h⇒6–11 am
11 h–15 h⇒11 am–3 pm
15 h–18 h⇒3–6 pm
18 h–23 h⇒6–11 pm
23 h–6 h⇒11 pm–6 am
s s’éloignent⇒s are drifting away
 s’éloigne⇒ is drifting away
{0} habitué{1}. Un mot gentil en caisse peut suffire.⇒{0} regular{1}. A kind word at the till may be enough.
Voir qui⇒See who
hausse⇒up
baisse⇒down
Vos passages sont en {0} de {1} % par rapport à la période d’avant.⇒Your visits are {0} {1}% compared with the period before.
Votre moment le plus fort est le {0}. Le plus calme est le {1}.⇒Your busiest time is {0}. The quietest is {1}.
{0} % des tampons sont ajoutés sans scanner la carte. Parlez-en à votre équipe.⇒{0}% of stamps are added without scanning the card. Talk to your team about it.
Je choisis les clients⇒I choose the customers
Tous les clients⇒All customers
Les habitués⇒Regulars
Ceux qui s’éloignent⇒Those drifting away
Ceux qui ne viennent plus⇒Those who stopped coming
Les nouveaux clients⇒New customers
Écrivez votre message.⇒Write your message.
{0} caractères au maximum.⇒{0} characters at most.
Choisissez les clients.⇒Choose the customers.
Rechargez la page et réessayez.⇒Reload the page and try again.
Ce message est déjà parti.⇒This message has already been sent.
Choisissez au moins un client.⇒Choose at least one customer.
Il n’y a aucun client dans ce groupe.⇒There are no customers in this group.
 et {0} de plus⇒ and {0} more
Ce téléphone ne peut pas recevoir de notifications.⇒This phone cannot receive notifications.
C’est activé, {0} ! Vos cadeaux et vos offres arriveront ici.⇒It’s on, {0}! Your gifts and offers will arrive here.
Burger complet, {0} ! {1} offert : montrez votre carte en caisse.⇒Burger complete, {0}! Free {1}: show your card at the till.
Bravo {0} ! Vous avez gagné {1}. Montrez votre carte en caisse.⇒Well done {0}! You won {1}. Show your card at the till.
{0}, ça fait longtemps ! On vous offre {1} avec votre prochain menu, jusqu’au {2}.⇒{0}, it’s been a while! Enjoy {1} on us with your next meal, until {2}.
Que pensez-vous de {0} ? Votre avis sur Google compte.⇒What do you think of {0}? Your Google review matters.
Que pensez-vous de {0} ? Votre avis sur Google : {1}⇒What do you think of {0}? Your Google review: {1}
Choisissez entre 1 et 20 visites.⇒Choose between 1 and 20 visits.
Collez le lien d’avis donné par Google (il commence souvent par https://g.page/r/…).⇒Paste the review link given by Google (it often starts with https://g.page/r/…).
Carte de fidélité {0}⇒{0} loyalty card
{0} tampons : {1}⇒{0} stamps: {1}
{0} tampons : {1} offert⇒{0} stamps: free {1}
TAMPONS⇒STAMPS
Votre carte : %@⇒Your card: %@
PROCHAIN CADEAU⇒NEXT GIFT
CARTE DE⇒CARD OF
Message de {0}⇒Message from {0}
Aucun message.⇒No message.
Vos cadeaux⇒Your gifts
Tampons⇒Stamps
Prochain cadeau⇒Next gift
Ce fichier n’est pas un certificat Apple (.cer).⇒This file is not an Apple certificate (.cer).
Certificat intermédiaire Apple ajouté.⇒Apple intermediate certificate added.
Ce certificat n’est pas un « Pass Type ID Certificate ».⇒This certificate is not a “Pass Type ID Certificate”.
Créez d’abord la demande de certificat ici, puis envoyez-la à Apple.⇒First create the certificate request here, then send it to Apple.
Ce certificat ne vient pas de la demande créée ici.⇒This certificate does not come from the request created here.
Ce certificat a expiré.⇒This certificate has expired.
Certificat de la carte ajouté.⇒Card certificate added.
Les deux certificats Apple ne vont pas ensemble. Prenez le certificat intermédiaire G4.⇒The two Apple certificates do not match. Use the G4 intermediate certificate.
L’Issuer ID contient seulement des chiffres.⇒The Issuer ID contains only digits.
Ce fichier n’est pas une clé de compte de service Google (.json).⇒This file is not a Google service account key (.json).
Apple Wallet n’est pas encore activé.⇒Apple Wallet is not ready yet.
Google Wallet n’est pas encore activé.⇒Google Wallet is not ready yet.
Google Wallet ne répond pas. Réessayez dans un instant.⇒Google Wallet is not answering. Try again in a moment.
À appeler⇒To call
Appelé⇒Called
Client⇒Customer
Pas intéressé⇒Not interested
Remplissez le restaurant, votre prénom et la ville.⇒Fill in the restaurant, your first name and the city.
Vérifiez le numéro de téléphone.⇒Check the phone number.
Choisissez une étape.⇒Choose a step.
Demande introuvable.⇒Request not found.
Super admin⇒Super admin
Accès de {0}⇒Access for {0}
Adresse :⇒Address:
{0}/owner⇒{0}/owner
Email :⇒Email:
Mot de passe :⇒Password:
Notez-le maintenant. Il ne sera plus affiché. Le responsable peut le changer dans ses réglages.⇒Write it down now. It will not be shown again. The owner can change it in the settings.
{0} à appeler⇒{0} to call
Aucun restaurant⇒No restaurants
Ajouter le premier restaurant⇒Add the first restaurant
Demande reçue depuis la page d’accueil⇒Request received from the home page
{0} à envoyer⇒{0} to send
Des responsables ont répondu OUI⇒Owners answered YES
Tout va bien. Tous les restaurants scannent et sont à jour.⇒All good. Every restaurant is scanning and up to date.
À faire⇒To do
Abonnements⇒Subscriptions
abonné{0}⇒subscriber{0}
en essai⇒on trial
par mois, prévu⇒per month, expected
Hors taxe⇒Before tax
reçus ce mois-ci⇒received this month
Est-ce que la carte est utilisée ?⇒Is the card being used?
{0} dans {1}. Passages par semaine, tous les restaurants.⇒{0} in {1}. Visits per week, all restaurants.
Votre activité⇒Your business
en 7 jours⇒in 7 days
Aucun restaurant ici.⇒No restaurant here.
Restaurants⇒Restaurants
Nom, ville ou email⇒Name, city or email
Retour aux restaurants⇒Back to restaurants
Ajouter un restaurant⇒Add a restaurant
Email du responsable⇒Owner’s email
Téléphone du responsable (facultatif)⇒Owner’s phone (optional)
Ville (facultatif)⇒City (optional)
Sa carte⇒Their card
Petit cadeau, au 5e tampon⇒Small gift, at stamp 5
Menu offert, au 10e tampon⇒Free meal, at stamp 10
Son abonnement⇒Their subscription
Jours d’essai⇒Trial days
Prix par mois HT (€)⇒Price per month before tax (€)
Créer le restaurant⇒Create the restaurant
Supprimer ce paiement ?⇒Delete this payment?
{0} du {1}. L’abonnement revient comme avant.⇒{0} from {1}. The subscription goes back to how it was.
{0} · {1} mois⇒{0} · {1} mo.
Paiements reçus ({0})⇒Payments received ({0})
Utilisation⇒Usage
carte{0}⇒card{0}
tampons en 7 jours⇒stamps in 7 days
clients en 30 jours⇒customers in 30 days
Abonnement⇒Subscription
Prix par mois, hors taxe⇒Price per month, before tax
Enregistrer un paiement⇒Record a payment
Enregistrer {amount} € ?⇒Record €{amount}?
{months} mois pour {0}. Le restaurant devient abonné et sa date de paiement avance.⇒{months} month(s) for {0}. The restaurant becomes a subscriber and its paid-until date moves forward.
Montant HT (€)⇒Amount before tax (€)
Nombre de mois⇒Number of months
Date du paiement⇒Payment date
Contact et accès⇒Contact and access
Email⇒Email
Inscription des clients⇒Customer sign-up
/staff/{0}⇒/staff/{0}
Créé le⇒Created on
Modifier le restaurant⇒Edit the restaurant
Nom⇒Name
Email du responsable (pour se connecter)⇒Owner’s email (used to log in)
Ville⇒City
Fin de l’essai⇒End of trial
Note privée⇒Private note
Nouveau mot de passe pour {0} ?⇒New password for {0}?
L’ancien ne marchera plus et le responsable devra se reconnecter.⇒The old one will stop working and the owner will have to log in again.
Créer⇒Create
Donner un nouveau mot de passe⇒Give a new password
Supprimer ce restaurant⇒Delete this restaurant
Tout supprimer pour {0} ?⇒Delete everything for {0}?
{0}, l’équipe, l’historique et les paiements seront effacés. C’est définitif.⇒{0}, the team, the history and the payments will be erased. This cannot be undone.
Écrivez « {0} » pour confirmer⇒Type “{0}” to confirm
Test : le lien dans ces messages marche seulement chez vous. Réglez BASE_URL avant d’écrire à de vrais clients.⇒Test: the link in these messages only works at your place. Set BASE_URL before writing to real customers.
SMS⇒SMS
WhatsApp⇒WhatsApp
Envoyé⇒Sent
{0} ne veut plus de messages ?⇒{0} wants no more messages?
Aucune offre ne lui sera plus envoyée par message. Sa carte continue de marcher.⇒No more offers will be sent by message. The card keeps working.
Ne plus envoyer⇒Stop sending
Ce client a répondu STOP⇒This customer replied STOP
Les {0} premiers sont affichés.⇒The first {0} are shown.
Ouvrez le message sur votre téléphone, envoyez-le, puis touchez « Envoyé ». L’offre dure {0} jours.⇒Open the message on your phone, send it, then tap “Sent”. The offer lasts {0} days.
Rien à envoyer. Quand un responsable répond OUI, les notifications partent toutes seules. Les autres messages arrivent ici.⇒Nothing to send. When an owner answers YES, notifications leave by themselves. The other messages arrive here.
Pas envoyé⇒Not sent
STOP⇒STOP
Envoyés récemment⇒Sent recently
Messages⇒Messages
À envoyer{0}⇒To send{0}
Appeler {0}⇒Call {0}
Suivre cette demande⇒Follow up this request
Étape⇒Step
Note⇒Note
Supprimer la demande de {0} ?⇒Delete the request from {0}?
Le nom et le numéro de {0} seront effacés.⇒The name and number of {0} will be erased.
Aucune demande pour l’instant.⇒No requests yet.
Demandes⇒Requests
Les restaurants qui veulent être rappelés, depuis votre page d’accueil.⇒Restaurants that want a call back, from your home page.
Wallet a besoin d’une adresse https. Lancez start-online.cmd pour tester, ou réglez BASE_URL.⇒Wallet needs an https address. Run start-online.cmd to test, or set BASE_URL.
Mode test : l’adresse change à chaque démarrage. Les cartes ajoutées aujourd’hui ne se mettront plus à jour ensuite.⇒Test mode: the address changes at each start. Cards added today will stop updating afterwards.
Avec un compte Apple Developer payant, créez la demande de certificat.⇒With a paid Apple Developer account, create the certificate request.
Télécharger la demande⇒Download the request
Sur {0}, créez un « Pass Type ID » (par exemple pass.com.votrenom.carte), puis son certificat avec la demande. Ajoutez ici le fichier .cer reçu.⇒On {0}, create a “Pass Type ID” (for example pass.com.yourname.card), then its certificate using the request. Add the .cer file you receive here.
Téléchargez le certificat intermédiaire « Worldwide Developer Relations G4 » sur {0} et ajoutez-le aussi.⇒Download the “Worldwide Developer Relations G4” intermediate certificate from {0} and add it too.
Compte de service : {0}⇒Service account: {0}
Créez un compte émetteur sur {0} et copiez l’Issuer ID.⇒Create an issuer account on {0} and copy the Issuer ID.
Dans Google Cloud, activez « Google Wallet API », créez un compte de service et sa clé JSON.⇒In Google Cloud, turn on “Google Wallet API”, then create a service account and its JSON key.
Dans la console Wallet, ajoutez l’email de ce compte de service comme utilisateur « Développeur ».⇒In the Wallet console, add this service account’s email as a “Developer” user.
Google commence en mode démo : seuls vos comptes de test peuvent ajouter la carte. Demandez ensuite l’accès à la publication.⇒Google starts in demo mode: only your test accounts can add the card. Then ask for publishing access.
Apple Wallet et Google Wallet⇒Apple Wallet and Google Wallet
Apple Wallet : {0}⇒Apple Wallet: {0}
Fichier Apple (.cer)⇒Apple file (.cer)
Ajouter le fichier⇒Add the file
Google Wallet : {0}⇒Google Wallet: {0}
Issuer ID⇒Issuer ID
Clé du compte de service (.json)⇒Service account key (.json)
Ces fichiers restent dans le dossier data/wallet de ce PC. Ne les envoyez à personne.⇒These files stay in the data/wallet folder on this PC. Do not send them to anyone.
Wallet⇒Wallet
Abonnés⇒Subscribers
En essai⇒On trial
À suivre⇒Needs attention
Dernier scan : {0}⇒Last scan: {0}
Aucun scan⇒No scans
{0}{1} % sur 7 jours⇒{0}{1}% over 7 days
Comme la semaine d’avant⇒Same as the week before
Payé jusqu’au⇒Paid until
Non fixée⇒Not set
Aucun paiement⇒No payment
Aucun⇒None
Non indiqué⇒Not given
carte client⇒customer card
cartes client⇒customer cards
 · notification⇒ · notification
 · revenu⇒ · came back
{0} dans un téléphone.⇒{0} on a phone.
Le bouton Wallet apparaît sur la carte des clients quand un des deux comptes est prêt.⇒The Wallet button appears on customers’ cards when one of the two accounts is ready.
prêt⇒ready
à faire⇒to do
Valable jusqu’au⇒Valid until
Expiré depuis le⇒Expired since
le site Apple⇒the Apple site
cette page Apple⇒this Apple page
la console Google Pay et Wallet⇒the Google Pay and Wallet console
Demande refusée⇒Request refused
Un problème est survenu⇒Something went wrong
Réessayez dans un instant.⇒Try again in a moment.
Action impossible⇒Not possible
Page introuvable⇒Page not found
Vérifiez l’adresse ou scannez à nouveau le code.⇒Check the address or scan the code again.
Reconnectez-vous.⇒Log in again.
Trop d’essais. Réessayez dans 15 minutes.⇒Too many tries. Try again in 15 minutes.
Trop de demandes. Réessayez plus tard.⇒Too many requests. Try again later.
La carte de fidélité est en pause pour le moment.⇒The loyalty card is paused for now.
Trop d’inscriptions. Réessayez dans 10 minutes.⇒Too many sign-ups. Try again in 10 minutes.
Carte introuvable⇒Card not found
Scannez à nouveau le code sur le comptoir, ou demandez en caisse de retrouver votre carte.⇒Scan the code on the counter again, or ask at the till to get your card back.
Carte introuvable.⇒Card not found.
Réessayez plus tard.⇒Try again later.
Demande incorrecte.⇒Invalid request.
Trop de demandes. Réessayez dans 10 minutes.⇒Too many requests. Try again in 10 minutes.
Apple Wallet a besoin d’une adresse https.⇒Apple Wallet needs an https address.
Google Wallet a besoin d’une adresse https.⇒Google Wallet needs an https address.
Vos données ont été effacées.⇒Your data has been erased.
Ouvrez l’adresse donnée par votre responsable.⇒Open the address given by your manager.
Code à 6 chiffres⇒6-digit code
Prénom ou code incorrect.⇒Wrong first name or code.
Trop de recherches sans scan. Réessayez dans 10 minutes.⇒Too many searches without a scan. Try again in 10 minutes.
Espace restaurant⇒Restaurant login
Mot de passe⇒Password
Email ou mot de passe incorrect.⇒Wrong email or password.
Vérifier le nom, le cadeau et la couleur⇒Check the name, the gift and the colour
Imprimer l’affiche et créer une première carte⇒Print the poster and create a first card
s vont⇒s will
 va⇒ will
partent⇒leave
part⇒leaves
partiront⇒will leave
partira⇒will leave
 tout de suite⇒ right away
 à 9 h, pour ne pas déranger la nuit⇒ at 9 am, so nobody is disturbed at night
restent⇒stay
reste⇒stays
 {0} {1} sans message, pour mesurer le vrai résultat.⇒ {0} {1} without a message, to measure the real result.
C’est parti : {0} client{1} recevoir l’offre.{2}{3}⇒Done: {0} customer{1} receive the offer.{2}{3}
Action annulée.⇒Action undone.
Confirmez d’abord cette action.⇒Confirm this action first.
Fiche enregistrée.⇒Details saved.
Tampons corrigés.⇒Stamps corrected.
Client supprimé.⇒Customer deleted.
Cadeau ajouté.⇒Gift added.
Entrez le nom du menu.⇒Enter the name of the meal.
Menu enregistré.⇒Meal saved.
Cadeau enregistré.⇒Gift saved.
Cadeau supprimé.⇒Gift deleted.
Message enregistré pour {0}. Les notifications sont en train de partir.⇒Message saved for {0}. The notifications are being sent.
leur⇒their
son⇒their
sa⇒their
{0} sur {1} téléphone. ⇒{0} on {1} phone. 
autres le liront⇒others will read it
autre le lira⇒other will read it
Ils le liront⇒They will read it
Il le lira⇒They will read it
{0} en ouvrant {1} carte.⇒{0} when they open {1} card.
Message envoyé à {0}. {1}{2}⇒Message sent to {0}. {1}{2}
Invitation activée.⇒Invitation turned on.
Invitation arrêtée.⇒Invitation turned off.
Carte⇒Card
Dernier passage⇒Last visit
Prénom changé. Il sert aussi à se connecter.⇒First name changed. It is also used to log in.
Employé supprimé.⇒Employee deleted.
Vérifiez le prix moyen, par exemple 12,50.⇒Check the average price, for example 12.50.
Vérifiez les champs.⇒Check the fields.
Réglages enregistrés.⇒Settings saved.
Le mot de passe actuel est incorrect.⇒The current password is wrong.
Choisissez au moins 10 caractères.⇒Choose at least 10 characters.
Mot de passe changé.⇒Password changed.
Administration⇒Administration
Mot de passe incorrect.⇒Wrong password.
Restaurant enregistré.⇒Restaurant saved.
Paiement enregistré. Payé jusqu’au {0}.⇒Payment recorded. Paid until {0}.
Paiement supprimé.⇒Payment deleted.
{0} est supprimé.⇒{0} has been deleted.
Marqué envoyé.⇒Marked as sent.
Remis dans la liste à envoyer.⇒Back in the list to send.
Ce client ne recevra plus de messages.⇒This customer will get no more messages.
Choisissez un fichier.⇒Choose a file.
Google Wallet enregistré.⇒Google Wallet saved.
Demande enregistrée.⇒Request saved.
Demande supprimée.⇒Request deleted.
Votre cadeau vous attend : {0}⇒Your gift is waiting: {0}
{0} offert ! Montrez votre carte.⇒Free {0}! Show your card.
Encore {0} pour {1}⇒{0} more for {1}
Encore {0} pour : {1} offert⇒{0} more for a free {1}
Entrez le nom du cadeau.⇒Enter the name of the gift.
Choisissez un tampon entre 2 et 9.⇒Choose a stamp between 2 and 9.
Il y a déjà un cadeau au {0}e tampon.⇒There is already a gift at stamp {0}.
{0} cadeaux au maximum, en plus du menu offert.⇒{0} gifts at most, besides the free meal.
Cadeau introuvable.⇒Gift not found.
Entrez le prénom.⇒Enter the first name.
Entrez votre prénom.⇒Enter your first name.
Ce numéro a déjà une carte.⇒This number already has a card.
Ce numéro a déjà une carte. Demandez en caisse de la remettre sur ce téléphone.⇒This number already has a card. Ask at the till to put it on this phone.
Ce code n’est pas une carte de fidélité.⇒This code is not a loyalty card.
Cette carte vient d’un autre restaurant.⇒This card is from another restaurant.
Cette carte Wallet n’est plus valable. Demandez au client de l’ajouter à nouveau.⇒This Wallet card is no longer valid. Ask the customer to add it again.
Code déjà utilisé. Demandez au client de rouvrir sa carte.⇒Code already used. Ask the customer to reopen their card.
Aucune carte avec ce numéro.⇒No card with this number.
Trop de temps a passé. Scannez la carte à nouveau.⇒Too much time has passed. Scan the card again.
La carte a changé. Scannez-la à nouveau.⇒The card has changed. Scan it again.
Carte supprimée.⇒Card deleted.
Choisissez 1, 2 ou 3 menus.⇒Choose 1, 2 or 3 meals.
Carte déjà tamponnée il y a peu de temps.⇒This card was stamped a short time ago.
Limite du jour atteinte. Prévenez le responsable.⇒Daily limit reached. Tell the manager.
{0} a atteint la limite de tampons du jour.⇒{0} reached today’s stamp limit.
Ce cadeau n’est pas disponible.⇒This gift is not available.
Le menu offert n’est pas encore disponible.⇒The free meal is not available yet.
Donnez d’abord le cadeau : {0}.⇒Give the gift first: {0}.
Cette offre n’est plus disponible.⇒This offer is no longer available.
Ce lien a expiré. Demandez-en un nouveau en caisse.⇒This link has expired. Ask for a new one at the till.
Cette action ne peut pas être annulée.⇒This action cannot be undone.
Ces tampons ont déjà servi pour une récompense.⇒These stamps were already used for a reward.
Annulez d’abord la récompense la plus récente.⇒Undo the most recent reward first.
Client introuvable.⇒Customer not found.
Ce numéro appartient déjà à une autre carte.⇒This number already belongs to another card.
Choisissez entre 1 et 9 tampons.⇒Choose between 1 and 9 stamps.
Choisissez ajouter ou retirer.⇒Choose add or remove.
Indiquez la raison.⇒Give the reason.
Cette carte a seulement {0} tampon{1}.⇒This card has only {0} stamp{1}.
Donnez d’abord le menu offert.⇒Give the free meal first.
Offre introuvable.⇒Offer not found.
Offre supprimée. Vous pouvez en lancer une autre.⇒Offer deleted. You can send another one.
Tous les messages sont déjà partis.⇒All messages have already been sent.
Envoi arrêté. Les clients déjà contactés gardent leur offre.⇒Sending stopped. Customers already contacted keep their offer.
{0} : bonjour {1}, ça fait longtemps ! Avec votre prochain menu, on vous offre {2}. Votre carte : {3}/r/{4} . Répondez STOP pour ne plus recevoir d’offres.⇒{0}: hello {1}, it’s been a while! With your next meal, enjoy {2} on us. Your card: {3}/r/{4} . Reply STOP to receive no more offers.
L’offre de cette semaine est déjà partie.⇒This week’s offer has already been sent.
Aucun client à contacter cette semaine.⇒No customers to contact this week.
Choisissez entre 0 et 180 jours d’essai.⇒Choose between 0 and 180 trial days.
Remplissez tous les champs.⇒Fill in all the fields.
Vérifiez l’email.⇒Check the email.
Cet email a déjà un compte.⇒This email already has an account.
Entrez un prénom.⇒Enter a first name.
Ce prénom existe déjà. Ajoutez une initiale.⇒This first name already exists. Add an initial.
Employé introuvable.⇒Employee not found.
Essai⇒Trial
Abonné⇒Subscriber
Vérifiez le montant, par exemple 29 ou 29,90.⇒Check the amount, for example 29 or 29.90.
Paiement en retard de {0} jour{1}⇒Payment {0} day{1} late
Aucun paiement enregistré⇒No payment recorded
Aucun scan depuis {0} jours⇒No scans for {0} days
N’a jamais scanné⇒Never scanned
Essai terminé⇒Trial ended
Essai fini dans {0} jour{1}⇒Trial ends in {0} day{1}
Essai fini aujourd’hui⇒Trial ends today
Restaurant introuvable.⇒Restaurant not found.
Entrez le nom du restaurant.⇒Enter the restaurant name.
Choisissez une situation.⇒Choose a status.
Vérifiez la date de fin d’essai.⇒Check the end of trial date.
Entrez un montant.⇒Enter an amount.
Choisissez entre 1 et 24 mois.⇒Choose between 1 and 24 months.
Vérifiez la date du paiement.⇒Check the payment date.
Aucun paiement à supprimer.⇒No payment to delete.
Responsable introuvable.⇒Owner not found.
Le nom écrit ne correspond pas. Rien n’a été supprimé.⇒The name you typed does not match. Nothing was deleted.
Cet envoi reste marqué : le client est déjà revenu ou a reçu une notification.⇒This stays marked as sent: the customer already came back or got a notification.
client⇒customer
message⇒message
notification⇒notification
carte⇒card
tampon⇒stamp
visite⇒visit
passage⇒visit
restaurant⇒restaurant

`;
export const EN = new Map(TEXT.split('\n').filter(l => l.includes('⇒')).map(l => { const i = l.indexOf('⇒'); return [l.slice(0, i), l.slice(i + 1)]; }));
