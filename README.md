# TestAptPhys – Académie d'Amiens

Application web (PWA, hors ligne) de passation et d'analyse des **tests d'aptitude physique** (Luc Léger, saut sans élan, vitesse 50 m / 30 m, tests complémentaires de sixième), **indépendante** du portail MesAppsEPS.

- **Auteur / propriétaire** : VinZNeuron – Vincent TOCQUIN
- **Production assistée par IA** : le code et les contenus ont été produits avec l'assistance d'un modèle d'intelligence artificielle (Claude, Anthropic), puis relus et validés par leur auteur.
- **Données** : tout reste dans le navigateur de l'appareil (aucun serveur). Base locale propre : `TestAptPhysAmiens`.

## Fonctions
- Import de la liste d'élèves (export CSV Pronote, sexe repris) ou d'un fichier de la plateforme nationale (élèves créés d'après le fichier).
- Passation : Luc Léger (bande son), saut, vitesse, tests complémentaires ; barèmes seconde (filles/garçons) et sixième.
- **Bilan** : ensemble, par classe, élèves à besoins / satisfaisants, fiches élèves (PDF), exports Excel.
- **Bilan › Comparatif** : comparaison d'**établissements, de bassins, de départements, de l'académie**. Chaque établissement exporte une *synthèse anonyme* (effectifs par niveau de maîtrise, sans nom ni prénom) ; le coordonnateur importe les synthèses reçues, compare et exporte en Excel. Un jeu de données de démonstration (fictif) est fourni.
- Sauvegarde complète `.xlsx` réimportable ; export au format de la plateforme nationale (sixième).

## Mise en ligne
GitHub Pages : *Settings › Pages › Deploy from a branch › main / (root)*.

Charte graphique : logo de l'académie d'Amiens, bleu `#000091`, rouge `#E1000F`.
