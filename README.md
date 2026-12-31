# LumaCircuit · Windows x64

Pilote tes éclairages depuis une seule interface. Crée des effets à partir du clavier, du son ou de tes écrans, puis enregistre tes profils pour les retrouver au démarrage.

## Installer et essayer

1. Si LumaCircuit tourne déjà, ouvre le menu de son icône près de l’horloge et choisis **Quitter**. Fermer la fenêtre laisse les LED actives.
2. Ouvre l’installateur **LumaCircuit-Setup** de la version choisie. L’installation concerne ton compte Windows. Cette version de test est non signée. Si Windows indique un éditeur inconnu, vérifie la provenance et l’empreinte avant de continuer.
3. À la première utilisation, ouvre **Périphériques**. Le moteur géré télécharge OpenRGB séparément et le lance en arrière-plan. Tu peux aussi garder ton serveur OpenRGB ou SignalRGB en mode Compatibilité. Évite de confier une même LED à deux applications. Garde tes services audio et de refroidissement.
4. Sélectionne une fois les appareils à éclairer. Pour le ROCCAT Pyro, essaie **Conserver le mode · animation** si ce choix est proposé. Sélectionne un effet puis masque la fenêtre.

## Au prochain démarrage

Sur une installation neuve, LumaCircuit se lance à la connexion Windows, reprend la dernière session et reconnecte les sorties sélectionnées reconnues sans ambiguïté. Un appareil inconnu reste éteint dans LumaCircuit. Les choix précédents sont conservés pendant la mise à jour.

| Pour changer ce comportement | Où aller |
| --- | --- |
| Lancer LumaCircuit à la connexion | Profils → Au démarrage |
| Reprendre la dernière session ou choisir un profil | Profils → Profil par défaut |
| Adapter le profil au matériel reconnu | Profils → Avec cette configuration |
| Reconnecter les sorties sélectionnées | Périphériques → Moteur et sorties |
| Reprendre une capture autorisée | Préférences |

Une association à une configuration reconnue passe avant le profil par défaut. La reprise de capture est facultative. Pour modifier un profil chargé, ajuste les effets puis choisis **Mettre à jour**. Pour en faire une copie, utilise **Enregistrer le profil**.

## Mises à jour

Ouvre **Mises à jour → Vérifier maintenant**. Tant qu’aucune version stable n’est publiée, continue à utiliser ta version de test. La vérification quotidienne est facultative. La recherche contacte GitHub sans envoyer tes profils, captures ou appareils.

Quand une nouvelle version est disponible, choisis **Télécharger la mise à jour**. Après contrôle de la taille et de l’empreinte SHA-256 fournie par GitHub, LumaCircuit affiche le fichier dans Téléchargements. Quitte l’application puis lance cet installateur. Le contrôle d’intégrité ne certifie pas l’identité de l’éditeur.

## Sources

Les instructions de compilation et de validation figurent dans [DISTRIBUTION.md](DISTRIBUTION.md). Le code de LumaCircuit est sous licence MIT. Les composants tiers conservent leurs licences. Le moteur externe OpenRGB est distribué séparément.
