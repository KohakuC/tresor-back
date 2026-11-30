# tresor-back
Le code du back-end (Express).

# Installation
Le code contient un fichier Docker pour pouvoir être exécuté sur n'importe quelle machine.

Installez Docker.

Créez un fichier .env qui contient les variables suivantes :
MONGO_URI (Comment se connecter à MongoDB)
BETTER_AUTH_SECRET (Identification de Better Auth)
BETTER_AUTH_URL (localhost 3000)

Exécutez ensuite la commande suivante dans le dossier racine :
>docker compose up

