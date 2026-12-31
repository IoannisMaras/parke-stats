# Παρκέ

Android εφαρμογή για ζωντανή καταγραφή στατιστικών ενός παίκτη μπάσκετ, με 3D γήπεδο. Δουλεύει χωρίς ίντερνετ.

- Κάθε push στο `main` χτίζει το APK με GitHub Actions και το ανεβάζει στα **Releases** ως `Parke.apk`.
- Η εφαρμογή βρίσκεται στο `app/src/main/assets/www`: `gl.js` (μηχανή WebGL2), `scene.js` (γήπεδο, παίκτης, κινήσεις), `app.js` (καταγραφή, ρολόι, στατιστικά), `style.css`. Ανοίγει και σε browser από το `index.html`.
- Το `MainActivity.java` είναι το κέλυφος Android: αποθήκευση σε αρχείο, δόνηση, κοινοποίηση.
- Γραμματοσειρά: Fira Sans (SIL Open Font License 1.1).
