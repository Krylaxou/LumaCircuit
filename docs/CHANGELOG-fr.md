## 0.13.0 — Expérience utilisateur

- Naviguez entre Éclairage, Appareils, Profils et Réglages. Simple et Studio partagent le même aperçu. Agrandissez-le ou mettez-le en pause et réglez son halo indépendamment des LED physiques.
- Retrouvez les réglages de Studio par effet, contraste, Pulsar et association des écrans. Les nouvelles installations démarrent en mode Simple. Les préférences existantes sont conservées.
- Enregistrez une copie depuis Éclairage. Pour remplacer un profil, sélectionnez-le dans Profils et utilisez la commande de mise à jour.
- Validation physique Windows en attente.

## 0.12.0 — Creative Lighting

- Créez des dégradés de 1 à 16 couleurs, choisissez parmi 50 palettes et partagez vos créations en JSON. L’éditeur propose un aperçu en modes Simple et Studio.
- Découvrez Rubans de soie, Spirale prismatique et Danse des braises, quatre nouveaux visualiseurs et des options de symétrie audio. La liaison des palettes audio et animation est facultative.
- Utilisez une palette ou un cycle RVB pour le fond et une palette pour Pulsar. Les profils existants restent pris en charge. La validation matérielle sous Windows reste à faire.

## 0.11.0 — Matériel et compatibilité

- Filtre par catégorie et compteurs de sorties actives, réservées ou sans LED accessible. Reconnaissance élargie des noms de contrôleurs et systèmes de refroidissement. La présence USB seule ne garantit pas la compatibilité RGB.
- Disposition par zone sur les contrôleurs compatibles hors clavier, avec anneau, ruban horizontal, mémoire verticale ou contour. Signalement des connecteurs sans LED configurée, sans modifier leur longueur.
- Restauration des anciennes sélections sans modification du format des profils. En cas de changement détecté de périphérique ou de zones, vérifier le matériel avant de réactiver sa sortie. Une correspondance exacte dépend des informations fournies par le moteur.
- Reprise anticipée des appareils disponibles pendant le démarrage. En mode géré, les éclairages reconnus comme associés à NZXT CAM ou Lian Li L-Connect sont réservés au logiciel concerné. Les protections des entrées et du refroidissement sont conservées.
- Validation physique Windows en attente.

## 0.10.5 — Performances (candidat de test)

- Envois SDK inchangés espacés uniquement après confirmation, avec battement régulier et cadence normale pour les nouveaux effets.
- Réutilisation des échantillons écran identiques, suppression de l’analyse audio redondante pendant la lecture native.
- Capture vidéo inutilisée limitée à 5 FPS en arrière-plan lorsque Windows le permet ; cadence normale restaurée si nécessaire.
- Respect des profils, des protections matérielles et du calibrage. Gains CPU/RAM à mesurer sur Windows.

## 0.10.4 — Matériel et stabilité (candidat de test)

- Vérification SDK en lecture seule : changement de contrôleur à nombre identique ou modification de cartographie, même si une notification est perdue.
- Libération de la dernière sortie désactivée sans modifier ses LED ; test lumineux ponctuel de nouveau disponible.
- Actualisation de l’inventaire USB partagé à la perte et à la redétection matérielles.
- Mise en cache des signatures et réutilisation des projections écran identiques, sans ralentir la cadence RGB.
- Protection M55, règles de cohabitation et profils maintenus ; aucun pilote USB expérimental.

## 0.10.3 — Détection USB et diagnostic

- Affichage des périphériques USB sans sortie RGB active et rapport de propriétés USB en lecture seule.
- Protection du clic droit de la M55 maintenue ; aucun pilote non vérifié pour le TECURS KB510.
- Optimisation des requêtes de détection et corrections de traduction.
- Publication à la demande du responsable du projet ; validation physique Windows encore nécessaire.

## 0.10.2 — Candidat de test

- Désactivation préventive du détecteur M55 dans le moteur OpenRGB géré ; contrôle RGB de la souris toujours bloqué. Validation physique nécessaire.
- Assistant USB en lecture seule pour identifier les périphériques manquants, sans pilote expérimental.
- Suppression des rafraîchissements d’aperçu identiques, cadence physique conservée.

## 0.9.7 — Installation et mises à jour

- Le guide affiche les réglages de connexion Windows et de reprise RGB. La dernière session est le choix initial. Les préférences existantes sont conservées.
- Ajout des vérifications manuelles et quotidiennes facultatives des versions stables, avec téléchargement sur demande et contrôle de l’intégrité.
- Raccourcis stables et contrôle de la fenêtre ouverte avant installation.
- Electron 45.8.3 et politique de sécurité du contenu pour l’interface.

## 0.9.6 — Démarrage et profils

### Première configuration

1. Quitte l’ancienne version via son icône près de l’horloge avant d’installer la nouvelle. Conserve G HUB pour ton casque.
2. Dans **Périphériques → Moteur et sorties**, vérifie que **Reprendre les sorties RGB précédemment sélectionnées au démarrage** est coché. Vérifie le nombre de sorties mémorisées. Si une ancienne version avait effacé ta sélection, active tes appareils une fois dans **Mes appareils**. Sur le Pyro, choisis **Conserver le mode · animation** si cette option est disponible avant d’activer le clavier.
3. Dans **Profils**, active **Lancer LumaCircuit à la connexion Windows**. L’application s’ouvre en arrière-plan à l’ouverture de session Windows. Le lancement automatique nécessite une installation stable.
4. Laisse **Reprendre ma dernière session** ou crée un profil nommé puis sélectionne-le comme profil par défaut. Le réglage **Avec cette configuration** est facultatif. Il associe un autre profil au moteur et à la liste précise des appareils RGB détectés avec des LED. Si un appareil est en double ou si le matériel change, le choix par défaut s’applique en l’absence d’une autre association reconnue.
5. Pour reprendre automatiquement une capture déjà configurée, active séparément cette option dans **Préférences**. Les profils ne donnent aucune autorisation. Windows peut nécessiter un nouveau choix de source.

### Utilisation quotidienne

- Le bouton **Charger** applique un profil. Modifie les effets, reviens dans **Profils** et utilise **Mettre à jour** pour remplacer les réglages et le nom du profil choisi. **Renommer** ne modifie que le nom. Le bouton supérieur **Enregistrer le profil** crée une nouvelle copie.
- **Supprimer** demande confirmation. Les associations au profil sont retirées. La suppression du profil par défaut rétablit la reprise de la dernière session sans éteindre les LED.
- Les effets, les couleurs, la vitesse, le profil de performances et les affectations d’écran sont enregistrés dans le profil. Le choix du moteur, la sélection des LED, les autorisations, les réglages par périphérique et le calibrage restent locaux. Le changement de profil n’active jamais un appareil inconnu.
- **Déconnecter** arrête la session en gardant les sorties mémorisées. Pour oublier une sortie, décoche-la. **Oublier la sélection** retire les sorties du moteur choisi après confirmation, en conservant les profils et le calibrage.
- Les appareils mémorisés absents sont recherchés à nouveau pendant environ une minute. Les délais de Windows et du moteur peuvent prolonger la reprise. En cas de conflit détecté, le moteur géré attend et revérifie les processus. Il ne ferme aucun logiciel. Tu peux suspendre la reprise ou te reconnecter manuellement.
- Les nouveaux effets **Voile polaire**, **Comètes jumelles** et **Marée lumineuse** fonctionnent en Animation et en Clavier réactif. Essaie-les avec tes palettes et ajuste la vitesse et la diffusion.

## 0.9.5 — Réaction et cohabitation

En mode Simple, choisis Animation ou Clavier réactif, puis Feu d’artifice. L’effet est également disponible dans Pulsar pour se superposer à l’audio ou à une capture.

**Réagir en arrière-plan** est précoché sauf choix contraire enregistré. Ouvre **Origine de l’effet** et choisis **Touche pressée** pour autoriser la localisation physique sur ce PC. Centre et Point aléatoire restent disponibles et ne demandent aucune position. Ce choix est indépendant des profils.

Lorsque LumaCircuit perd le focus, le module local LumaPulse ne fonctionne que pour Pulsar ou Clavier réactif si la case est cochée. Dans le mode localisé, il traite les positions de toutes les frappes de la session Windows, y compris les saisies sensibles. Les positions peuvent révéler ce que tu tapes. Décoche la case pour interrompre ce traitement. Les positions sont regroupées brièvement dans une grille de LED, sans conversion en texte ni journalisation. Les sorties RGB peuvent refléter ces positions. La sélection de source et le calibrage mettent ce traitement en pause. Le retour au premier plan rend le contrôle au clavier de la fenêtre.

La grille vise les positions physiques ISO 105 et les touches communes au TKL. Fn n’est pas localisable si le clavier ne l’envoie pas. Certains remappages, touches spéciales ou claviers non standard peuvent différer.

### Périphériques et applications

Dans **Périphériques → Moteur et sorties**, clique sur **Vérifier les conflits** après un changement. Les vérifications automatiques pendant le fonctionnement du moteur géré sont espacées de 15 secondes.

- **Cohabitation possible** indique une application reconnue qui ne bloque pas à elle seule le démarrage.
- **Moteur et logiciel actifs** indique une exécution simultanée. Vérifie que les couleurs restent stables.
- **Sorties réservées** indique que LumaCircuit exclut de ses envois les périphériques reconnus de cette marque en mode géré. Par exemple G HUB reste disponible pour ton casque et ton micro. Pour retrouver le Pyro si Swarm le réserve, quitte Swarm si possible, revérifie les conflits et active le clavier.
- **Moteur en pause** indique une autre instance OpenRGB, SignalRGB ou un autre contrôleur jugé concurrent. Pour le conserver, utilise Compatibilité et attribue manuellement chaque appareil à un seul logiciel.

La détection repose sur le nom des processus et les informations fournies par OpenRGB. Elle ne prouve pas l’absence de conflit et ne bloque pas la détection initiale du matériel par OpenRGB. Les contrôleurs génériques et les synchronisations entre marques nécessitent une vérification manuelle. LumaCircuit ne ferme aucun programme tiers.

## 0.9.4.1 — Simple et Studio

En haut de la fenêtre, choisis **Simple** pour garder les effets, le clavier et les réglages courants ensemble. **Studio** reste la vue initiale. Les deux vues partagent les mêmes paramètres et le choix d’interface est mémorisé sur ce PC. Ouvrir les profils ou le diagnostic donne accès à Studio. Pour revenir, clique sur Simple.

- Pour une animation autonome, choisis Animation et Arc-en-ciel.
- Pour superposer une onde, choisis Pulsar puis Anneau. Réagir en arrière-plan est activé par défaut si aucune préférence n’existe. Désactive cette option pour limiter les réactions à LumaCircuit.
- Pour essayer les visualiseurs sans source, clique sur Audio puis Démo silencieuse. Les sorties actives suivent également cette démo.
- Pour modifier le calibrage et les affectations d’écran, utilise Studio.

## 0.8.4 — Périphériques
Vue pleine largeur, cartes avec interrupteurs et aperçu des trames, réglages individuels et accès séparé aux moteurs.

## 0.8.3 — Installation guidée du moteur
- Téléchargement officiel avec nouvelle tentative, secours Chocolatey et extraction sélective du ZIP portable x64.
- SHA-256 connu obligatoire avant extraction/import ; contrôle des archives déjà importées.
- Installation et détection en un clic, sans cocher automatiquement les appareils ; annulation, réparation du moteur seul et affichage de la source.
- Réglages Pyro 5–25 i/s inchangés. Aucun OpenRGB ou Chocolatey redistribué.

## 0.8.2 — Fluidité du Pyro
- Plafond Pyro configurable 5/10/15/20/25 i/s, repli 5 i/s et confirmation des hausses.
- Cap global respectant les profils, mémorisé et affiché ; compteur d’envois SDK pour le Pyro.
- Calculs et trames non nécessaires évités ; autres périphériques, profils et moteur importé inchangés.
- 57 tests automatisés réussis ; cadence physique à valider.

## 0.8.1 — Correctif G HUB
- Ignore uniquement l’exécutable exact lghub_updater.exe dans la détection des conflits.
- Continue de bloquer le contrôleur G HUB actif et les autres conflits connus, y compris après lancement du moteur.
- Conserve le moteur OpenRGB déjà importé et les préférences 0.8.0.

## 0.8.0 — Autonomie matérielle (bêta)
- Moteur portable OpenRGB 1.0 installé sur demande depuis la source officielle ou ZIP importé ; aucun binaire tiers embarqué.
- Démarrage SDK local dédié, vérification des conflits et arrêt du processus géré à la fermeture réelle ; reprise au lancement Windows.
- Détection et choix explicite des sorties, test Direct ponctuel si annoncé, protection Pyro.
- Mode externe et paramètres existants conservés, stockage séparé des sélections.
- Aucun pilote ajouté automatiquement ; compatibilité physique et téléchargement réel à valider.
- 52 tests automatisés réussis (dont simulations du moteur et du SDK).

## 0.7.2 — Performance
- Nouvelle icône onde prismatique, sans lettres.
- Moteur réactif inactif sans frappes ; réveil à la première frappe, arrêt après extinction.
- Optimisation couleur et FFT, calculs mémorisés, sous-arbre des réglages stable, duplication de mappage et de vidéo réduite.
- Diagnostic CPU et RAM des processus Electron, sur demande (10 secondes).
- 41 tests, comparaison exacte sur 200 trames de couleurs, comparaison audio, tests UI et cadence.
- Aucun changement des cadences cibles ni des protocols RGB.

## 0.7.1 — Studio
- Logo LC original, navigation française, état de capture, contrôles et palettes plus lisibles.
- Mode Confort visuel persistant, focus visible, dialogue de capture avec Tab/Échap et retour du focus.
- Mise en page adaptative et aperçu fixe pour fenêtres larges.
- Aucun changement des algorithmes RGB ni du schéma des profils.
- 38 tests moteur réussis ; parcours UI Chromium contrôlés.

## 0.7.0
- Démarrage Windows optionnel hors installation, zone de notification, fermeture masquée, reprise des sorties mémorisées.
- Capture simultanée de plusieurs écrans et attribution clavier/souris/OpenRGB ; mode SignalRGB Split facultatif.
- Profils multiples, renommage, import/export JSON, restauration de session, lecture des anciens profils.

## 0.6.5
- Visualiseur audio : 18 effets, 42 palettes, six fréquences et couleurs, faders, démo silencieuse.
- Profils Potato/Normal/Fluide, FFT réutilisée, échantillonnage écran ciblé, maintien SignalRGB sans trames identiques inutiles.
- Protocole SignalRGB 0.6.4 inchangé. Migration locale non destructive et lanceur d’installation pour Windows.

## 0.6.4
- Calibration visuelle par déplacement/redimensionnement du rectangle, cadre surligneur jaune, poignées et commandes clavier.
- Nouveau repère SignalRGB, ancien protocole et effets conservés.

## 0.6.3
- Aperçus matériels OpenRGB, inventaire USB passif et estimations SignalRGB.
- Repère rectangulaire et projection continue expérimentale, décalage indépendant du pavé.

## 0.6.2
- Canevas SignalRGB continu, mode repère isolé, preset Pyro 85 × 45 %.
- Éclairage minimum par effet, teinte fixe/complémentaire/identique, saturation et contraste.
- Quatre nouvelles palettes contrastées.

## 0.6.1
- Protocole SignalRGB 0.5.1 compatible (par défaut), géométrie 0.6 en option.
- Minimized-window timer and fixed dashboard/keyboard preview.
- Guard against OpenRGB transport backlog, limit keyboard/mouse cadence and prevent overlapping selections.

# Changelog
 
## 0.6.0

Clavier 105 touches ou TKL, correction du canevas SignalRGB 0.6, double sortie SignalRGB et OpenRGB, réglages par appareil OpenRGB, neuf vues audio, harmonies et Pulsar complémentaire global.

 
## 0.5.1

Mode détecté par appareil, sortie ponctuelle par défaut sur Pyro, test rouge et application d’une image sans demander un changement de mode.

## 0.5.0

- OpenRGB ignore les trames identiques et permet de choisir la cadence.
- Test blanc, gain, identification et correction des touches.
- Pulsar Anneau et Étoile sur RGB wave, réglages mémorisés dans le profil.
- Installateur Windows x64, raccourcis et limitation à une instance.

## 0.4.0
Palettes et teinte, visualisation audio, SignalRGB Canvas, test des LED et diagnostic OpenRGB.
 
## 0.3.0
Neuf styles, réactions simultanées, profil local, réglages contextuels et connexion au serveur SDK OpenRGB local.

## 0.2.4
- Removed the extra permission-check/request handlers that could reject Electron display capture before the selected source handler ran.
- Added explicit capture-source diagnostics in the Electron main process.
- Added a visible live video source preview beside the virtual keyboard.
- Screen Reactive now samples a separate colour region for each virtual key from the actual captured frame.
- Removed synthetic Screen Reactive and Audio Visualizer signals when no real capture is active.
- Updated version labels and documentation.


## 0.2.3
- Hardened Electron display-capture permission checks for both local development and packaged `file://` builds.
- Added permission and source-resolution diagnostics to the Electron main process.
- Added animated demo signals for Screen Reactive and Audio Visualizer when no capture stream is connected.
- Kept the keyboard preview functional independently of physical hardware and screen/audio capture.


- Ne bloque plus la capture sur le contrôle `request.userGesture` d’Electron après la sélection explicite d’une source.
- Ajoute un état de connexion visible et désactive le bouton pendant l’initialisation.
- Affiche `Stop capture` dès que le flux est établi et permet d’annuler le sélecteur.

# Changelog

## 0.2.0 — LumaCircuit
- Renamed the application from ALEX RGB Studio to LumaCircuit.
- Added a built-in picker for screen/window capture sources.
- Added Windows system-audio loopback through Electron's display-capture handler.
- Improved audio band responsiveness and connected the smoothing control to the capture engines.
- Added Windows setup/start scripts to handle Electron's install-script/cache issue.
- Documented a modular adapter architecture for keyboards, mice, fans, LED strips, ambient lighting and displays.
- Hardware RGB output remains disabled until each device protocol/SDK is verified.


## 0.2.2
- Added a permission-check handler for Electron display capture to prevent the permission pre-check from rejecting `getDisplayMedia`.
- Restricted display-capture permission to the LumaCircuit app origin.
- Added actionable capture error explanations and expandable technical details.
- Kept the stop-capture control visible and added a dedicated cancel-selection action.

## 0.8.5 — Zones lumineuses et mémoire du Pyro

- Le Pyro reprend le choix « Conserver le mode · animation » lorsque le mode annoncé par OpenRGB le permet. Sinon, le choix reste mémorisé pour la prochaine détection compatible.
- Les appareils dont OpenRGB décrit toutes les LED par zones proposent un repérage turquoise de deux secondes. Les autres zones de cet appareil s’éteignent brièvement pendant ce test.
- Chaque zone peut suivre l’effet ou afficher une couleur fixe. L’intensité se règle par rapport à celle de l’appareil. L’ordre des LED peut être inversé. Si la disposition change, les réglages qui ne correspondent plus sont ignorés.


## 0.8.6 — Calibrage automatique des claviers

LumaCircuit compare les noms des LED avec les lignes de la grille OpenRGB. Il faut au moins trois positions concordantes parmi A, Q, Z et W, aucune contradiction et 75 % de noms reconnus sans doublon. Le compteur indique les noms reconnus et ne mesure pas la précision physique.

Un nouveau clavier compatible utilise cette disposition automatiquement. Pour un clavier déjà configuré, ouvrir Périphériques, activer le clavier puis ouvrir ses réglages en répartition par LED. Appliquer le calibrage automatique si le bouton apparaît. Le bouton de retour restaure la disposition précédente. Les corrections manuelles restent prioritaires.


## 0.9.0 — Matériel, performances et distribution

Cette version regroupe les étapes 0.8.7 et 0.9.0. Dans Périphériques, ouvrir les réglages d’un appareil multicolore puis Couleurs. Chaque zone reprend le motif choisi. Anneau commence en haut et tourne dans le sens horaire. Contour commence en haut à gauche. Horizontal va de gauche à droite et Vertical de haut en bas. Le sens peut être inversé par zone lorsque le moteur fournit une liste de zones complète. Les réglages existants priment sur les nouvelles valeurs par défaut.

Le moteur doit déjà reconnaître le contrôleur et exposer ses LED. LumaCircuit ne crée pas de nouveaux pilotes et ne règle pas la vitesse des ventilateurs. Un éclairage branché à un connecteur de carte mère peut apparaître comme une zone du contrôleur.

## 0.9.2 — Stabilité et interface des périphériques

Cette livraison inclut les corrections prévues en 0.9.1. Après une coupure, « Reconnecter ma sélection » relance une détection et reprend les appareils sélectionnés dont l’identité est unique et le mode compatible. Si deux appareils ont la même identité, ils restent inactifs. Certains paramètres invalides reprennent une valeur utilisable au chargement.

Dans Périphériques, la recherche accepte le nom, le type ou la marque annoncée, avec ou sans accents. Les filtres Tous, Actifs et Inactifs changent uniquement la vue. Le bandeau coloré des réglages représente les couleurs envoyées. Échap quitte le repérage puis permet de revenir à la liste hors des menus de sélection.


## 0.9.3 — Démarrage et conflits RGB

Au premier lancement, le guide explique les deux modes de contrôle, le réglage du clavier et la démo audio. Pour le revoir, ouvre Vue d’ensemble puis Premiers pas.

Si une sortie mémorisée manque au démarrage du moteur géré, LumaCircuit peut refaire deux détections après environ 1,8 puis 3,5 secondes. La durée réelle dépend du serveur. Dans Périphériques, Actualiser ma sélection relance la détection et tente de récupérer les appareils déjà choisis. Cela peut interrompre brièvement les effets. Les doublons restent à vérifier manuellement. Aucun pilote supplémentaire n’est installé.

Dans Moteur et sorties, clique sur Vérifier les conflits. Les alertes reposent sur les noms des processus et ne constituent pas une preuve d’utilisation des LED. Le moteur géré ne ferme aucun logiciel tiers. G HUB seul en zone de notification ou en mise à jour ne bloque plus la détection. Son agent reste bloquant. Reprendre après fermeture vérifie les processus toutes les trois secondes, jusqu’à vingt fois, puis relance une détection si la liste est vide. Attends que la détection soit terminée. Tu peux annuler cette surveillance. Les services qui gèrent aussi des pompes ou ventilateurs doivent rester disponibles. Si nécessaire, reste en mode Compatibilité en attribuant chaque appareil à un seul logiciel.

Les sélections sont séparées par moteur. L’installation sur un profil existant vérifie la configuration du démarrage Windows. Si elle ne peut pas retrouver une entrée activée, elle ne force pas l’activation. Vérifie ton choix dans Préférences.

## 0.9.4 — Pulsar hors de la fenêtre

Choisis un effet Pulsar (Anneau, Étoile ou Horizontale) ou le mode Clavier réactif. Dans les réglages de l’effet, coche « Réagir en arrière-plan ». La préférence est locale, désactivée par défaut, indépendante des profils importés et conservée après redémarrage. Sélectionne une origine centrale ou aléatoire. Le calibrage et la sélection d’une source mettent cette fonction en pause.

Lorsque la fenêtre perd le focus, le module Windows LumaPulse.exe utilise les événements de clavier physique de Windows. Il vérifie uniquement le type d’appareil et le drapeau de relâchement, efface le tampon et transmet un signal identique à chaque impulsion, au maximum une fois par 35 ms. Il ne traduit pas de texte, ne conserve pas de frappes et ne communique pas l’identité des touches à LumaCircuit. Tous les claviers de la session peuvent déclencher cet effet, y compris dans les champs de saisie. Les répétitions automatiques peuvent aussi déclencher une impulsion. Décoche la case pour le désactiver. Le retour au premier plan rétablit la réaction localisée habituelle et arrête le module externe.

La superposition de Pulsar est également appliquée aux couleurs envoyées aux appareils associés à un écran particulier. Les modes d’éclairage et les restrictions propres au matériel restent applicables.
