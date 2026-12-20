# MySQL Database Setup

This backend uses Java 21, Spring Boot, Spring Data JPA, Hibernate, and Flyway.
The production schema is created only by Flyway migrations.

## Requirements

- Java 21
- Maven 3.9+
- MySQL 8.0+
- A MySQL account that can create the `blood_donor_db` database or a database account with table privileges

## 1. Create the database and application user

Run the following in MySQL as an administrator:

```sql
CREATE DATABASE blood_donor_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

CREATE USER 'bdf_user'@'localhost'
    IDENTIFIED BY '<strong-password>';

GRANT ALL PRIVILEGES ON blood_donor_db.* TO 'bdf_user'@'localhost';
FLUSH PRIVILEGES;
```

Use a strong password and replace the placeholder before running the commands.

## 2. Configure environment variables

Windows PowerShell:

```powershell
$env:MYSQL_URL='jdbc:mysql://localhost:3306/blood_donor_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
$env:MYSQL_USER='bdf_user'
$env:MYSQL_PASSWORD='<strong-password>'
$env:JWT_SECRET='<at-least-32-character-random-secret>'
```

The application also supports `MYSQL_URL`, `MYSQL_USER`, `MYSQL_PASSWORD`,
`JWT_SECRET`, `JWT_EXPIRATION_MS`, and `CORS_ORIGINS`.

## 3. Build and run

From the `backend` directory:

```powershell
mvn clean package
mvn spring-boot:run
```

Spring Boot starts Flyway before Hibernate. Flyway applies
`src/main/resources/db/migration/V1__create_blood_donor_database.sql`.
Hibernate is configured with `ddl-auto=validate`, so it verifies the schema
but does not modify production tables.

## 4. Verify the migration

Connect to MySQL:

```powershell
mysql -u bdf_user -p blood_donor_db
```

Run:

```sql
SHOW TABLES;

SELECT version, description, success
FROM flyway_schema_history
ORDER BY installed_rank;

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'blood_donor_db'
ORDER BY table_name;
```

The database should contain:

- `users`
- `donors`
- `blood_requests`
- `donation_camps`
- `donations`
- `donation_certificates`
- `blood_banks`
- `blood_inventory`
- `notifications`
- `audit_logs`

No donor or inventory records are inserted by the migration.
The initial `blood_inventory` table is intentionally empty.

## 5. Run automated database tests

The test suite uses H2 in MySQL compatibility mode to verify:

- Flyway applies the initial migration.
- All ten tables are created.
- Every entity can be saved, updated, retrieved, and deleted.
- Entity relationships and foreign keys are valid.

Run:

```powershell
mvn test
```

To run the application with the local H2 development profile:

```powershell
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

The `dev` profile is for local development only. Production defaults to MySQL.

## Security notes

- Keep `MYSQL_PASSWORD` and `JWT_SECRET` outside source control.
- Do not commit real database credentials.
- Public donor search responses omit phone, email, address, PIN code, age, weight,
  and gender.
- Full donor details are returned only by a controlled donor profile lookup.
- The migration contains constraints and indexes, but application validation
  should still validate every request.
