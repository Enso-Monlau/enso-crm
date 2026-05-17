
# Arrancar n8n

Guía de uso de n8n

Con el proyecto ya arrancado (revisa que en Docker tienes el contenedor de n8n levantado), accede al siguiente enlace: http://localhost:5678

<img width="1920" height="1020" alt="image" src="https://github.com/user-attachments/assets/f7630490-d8df-485e-8429-e32e0de8a52b" />


Dale a create Workflow, y dentro del editor de flujos, iras a los tres puntitos que aparecen en la parte superior derecha, y harás clic en Import File

<img width="1277" height="571" alt="image" src="https://github.com/user-attachments/assets/ad8cc15e-f57e-4471-874b-97c397fd5c91" />


Importarás el .json que se encuentra dentro del repositorio en la carpeta n8n/workflows. Una vez importado, haz clic en el nodo de Send Email.

<img width="1880" height="881" alt="image" src="https://github.com/user-attachments/assets/dfa9896e-d32b-41c2-85c6-c8dad03f7bae" />


Ahora, deberás de configurar las credenciales, asegúrate de que queden tal y como se ve en la imagen:

<img width="1167" height="739" alt="image" src="https://github.com/user-attachments/assets/8aa1a8b5-a43d-4ac8-83c6-f743bf0d0a25" />


En el campo de la contraseña deberás de introducir un código de 16 dígitos que te habré compartido por privado

Recuerda tener bien configurado el archivo .env, asegúrate de tener la siguiente línea:

N8N_ACTIVATION_WEBHOOK=http://n8n:5678/webhook/send-activation-email

Para usar con mayor comodidad n8n, recuerda a darle a publicar el Workflow:

<img width="1244" height="541" alt="image" src="https://github.com/user-attachments/assets/14b5f7a1-b9c5-43f4-9cf9-1a6bcdc58790" />




