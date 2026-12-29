# Earskip

Appuie à ta place sur « Passer l'intro », « Passer le résumé » et « Passer le générique » sur les sites de streaming. Pour Firefox, Edge et Chrome.

[English version](README.md) · [Le site, avec un lecteur à essayer](https://glime32.github.io/earskip/fr/)

![Un lecteur de démonstration montre « Passer l'intro », Earskip appuie dessus, la vidéo saute à la fin de l'opening](docs/demo-fr.webp)

Il n'y a rien à régler. Quand le site montre son bouton « Passer », Earskip appuie dessus. Si tu reviens en arrière pour regarder l'opening, elle le laisse jouer.

- Elle n'appuie jamais sur « Passer l'annonce ».
- Elle n'envoie rien : ni compte, ni mesure d'audience, ni serveur. [Vie privée](PRIVACY.md)
- Elle demande l'accès aux seuls sites de la liste, pas à toutes les pages que tu visites.
- Moins de 300 lignes de JavaScript, aucune dépendance, rien à compiler.

## Sites

Netflix, Prime Video, Disney+, Crunchyroll, ADN, Canal+, HBO Max, Apple TV, Paramount+, Hulu, Peacock et Plex.

Tous passent l'essai sur un lecteur simulé qui imite leur bouton, dans de vrais Firefox et Edge ; Prime Video a aussi été rejoué sur des pages enregistrées, Netflix et Disney+ sur des morceaux. Le détail par site est dans [docs/players](docs/players/README.md), en anglais. Aucun n'a encore été vérifié sur le vrai site en direct, parce qu'il faut un abonnement. Si tu en as un, regarde un épisode et [dis-nous si ça marche](CONTRIBUTING.md).

Certains sites de streaming interdisent ce genre d'outil dans leurs conditions. Earskip appuie seulement sur un bouton qu'ils affichent déjà, et c'est à toi de choisir si tu l'utilises chez eux.

## Installer

**Télécharger :** [dernière version](https://github.com/glime32/earskip/releases/latest), prêt à servir.

Les liens des boutiques arriveront ici à la sortie. En attendant, [charge le dossier](CONTRIBUTING.md).

## Comment ça marche

Toutes les 0,4 seconde, sur les sites de la liste, Earskip cherche un bouton visible près d'une vidéo en lecture. Elle connaît les marques que certains sites mettent sur leurs boutons, et ce que ces boutons disent dans environ 35 langues. Elle appuie une fois par sorte de bouton et par épisode, puis vérifie que la vidéo a avancé. Sinon, elle réessaie deux fois et s'arrête.

## La suite

Certains lecteurs n'ont aucun bouton « Passer ». Nous avons essayé de reconnaître un opening à sa musique, sur 29 épisodes de cinq séries libres : 9 openings trouvés sur 24, aucun avant le quatrième épisode. Ce n'est pas assez, donc ce n'est pas dans Earskip. Nous y reviendrons si nous en trouvons 8 sur 10 dès le troisième épisode.

Le code est sous licence MIT. Les images viennent de « Sol Levante » (2020), Akira Saitoh, Production I.G, Netflix, sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr), remontées : voir [CREDITS](CREDITS.md). Sans lien avec les services cités ; leurs noms appartiennent à leurs propriétaires.
