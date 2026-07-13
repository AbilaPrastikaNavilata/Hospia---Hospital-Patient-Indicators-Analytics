# Panduan Deploy Hospia ke VPS (Docker, Nginx & Certbot SSL)

Panduan ini menjelaskan langkah demi langkah untuk melakukan deploy aplikasi **Hospia** ke VPS menggunakan **Docker Compose**, **Nginx** sebagai reverse proxy, dan **Certbot (Let's Encrypt)** untuk SSL otomatis pada domain **https://hospia.cloud**.

---

## 📦 Prasyarat pada VPS

Pastikan server VPS Anda sudah terpasang:
1. **Docker**: `docker --version`
2. **Docker Compose**: `docker compose version`
3. Domain **hospia.cloud** dan **www.hospia.cloud** sudah diarahkan (A Record) ke IP Publik VPS Anda.

---

## 🛠️ Langkah-Langkah Deployment

### 1. Salin Source Code & Konfigurasi ke VPS
Clone repositori atau salin file project Anda ke dalam folder tertentu di VPS (misal: `/var/www/hospia`).

### 2. Buat File `.env` di VPS
Buat file `.env` di root folder project Anda di VPS dan isi nilainya (sesuaikan dengan environment database Anda):

```env
DATABASE_URL="postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres"
NEXTAUTH_SECRET="buat-secret-acak-minimal-32-karakter"
NEXTAUTH_URL="https://hospia.cloud"
AUTH_SECRET="buat-secret-acak-minimal-32-karakter"
```

---

### 🔑 3. Pengajuan Sertifikat SSL Pertama Kali (Certbot Bootstrapping)

Karena Nginx dikonfigurasi untuk menggunakan SSL, Nginx **tidak akan bisa berjalan** pertama kali jika file sertifikat SSL dari Certbot belum terbentuk di VPS. Gunakan trik berikut untuk pengajuan sertifikat pertama kali:

#### A. Ubah Sementara Konfigurasi Nginx
Ubah isi file `nginx/conf.d/default.conf` di VPS menjadi konfigurasi HTTP saja agar Certbot bisa melakukan verifikasi ACME Challenge:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hospia.cloud www.hospia.cloud;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 200 "OK - Nginx Siap untuk Certbot";
    }
}
```

#### B. Jalankan Container Nginx
Jalankan container nginx saja terlebih dahulu:
```bash
docker compose up -d nginx
```

#### C. Lakukan Request Sertifikat SSL ke Let's Encrypt
Jalankan perintah Certbot di bawah ini untuk mengunduh sertifikat SSL gratis:
```bash
docker compose run --rm certbot certonly --webroot --webroot-path=/var/www/certbot --email email-anda@example.com --agree-tos --no-eff-email -d hospia.cloud -d www.hospia.cloud
```
*(Ganti `email-anda@example.com` dengan alamat email aktif Anda untuk notifikasi pembaruan)*

Jika berhasil, file sertifikat SSL Anda akan tersimpan di direktori `./nginx/certbot/conf/live/hospia.cloud/`.

---

### 🚀 4. Jalankan Aplikasi Secara Penuh

#### A. Kembalikan Konfigurasi Nginx ke SSL
Kembalikan konfigurasi `nginx/conf.d/default.conf` ke konfigurasi SSL lengkap (yang sudah kami sediakan di dalam folder project):

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hospia.cloud www.hospia.cloud;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://$host$request_uri;
    }
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name hospia.cloud www.hospia.cloud;

    ssl_certificate /etc/letsencrypt/live/hospia.cloud/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/hospia.cloud/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384;

    location / {
        proxy_pass http://app:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### B. Nyalakan Seluruh Service (App + Nginx + Certbot)
Matikan nginx sementara dan jalankan kembali seluruh docker compose:
```bash
docker compose down
docker compose up -d --build
```

Aplikasi Hospia sekarang sudah aktif secara penuh di **https://hospia.cloud** dengan enkripsi SSL HTTPS Let's Encrypt!

---

## 🔄 Pembaruan SSL Otomatis
Sertifikat Let's Encrypt berlaku selama 90 hari. Konfigurasi `certbot` di `docker-compose.yml` telah diprogram untuk otomatis mencoba melakukan perpanjangan (renew) setiap 12 jam sekali di latar belakang.

Untuk memuat ulang sertifikat baru ke Nginx setelah diperbarui, Anda bisa menambahkan cronjob di VPS Anda untuk melakukan reload Nginx secara berkala (misal seminggu sekali):
```bash
0 0 * * 0 docker compose exec -T nginx nginx -s reload
```
