# Blood Donor Finder & Emergency Blood Request Network

## Run

The frontend remains a browser application, but application data is now backed by
the Spring Boot/MySQL service.

1. Configure MySQL using [backend/DATABASE_SETUP.md](../backend/DATABASE_SETUP.md).
2. From `backend`, run `mvn spring-boot:run`.
3. Open `http://localhost:8080` in Chrome, Edge or Firefox.

The backend packages the existing frontend files into its static resources.

## Files
- `index.html` - pages
- `project.css` - design
- `project.js` - logic
- `locations.js` - states, districts, mandal/village suggestions

## Features
- Donor registration, search, and "My Profile" (change availability, delete record)
- Compatible blood group matching
- Eligibility checker (age 18-65, weight 45 kg+, gap 90 days men / 120 days women)
- Emergency requests (submitted from Request Blood; managed by the admin)
- Login and registration. The FIRST account created becomes the Administrator; later accounts are normal users
- Admin Dashboard (administrators only): stats, blood requests (find donors, mark fulfilled, delete), registered users (make admin, remove), registered donors, donation camps (add, delete), record a donation
- Donation Camps page for everyone: upcoming camps, filter by state and district, call and WhatsApp share
- Donation certificates (verify and print for everyone; issue for administrators only)
- All 28 states and 8 union territories with districts
- Demo records in every district (switch off with the checkbox at the top)
- Certificate as an image: download, print, share, sample preview

## Demo walkthrough
1. Register a donor and copy the Donor ID.
2. Post a blood request on Request Blood.
3. Login > Create an account (the first account becomes the administrator) and the Admin Dashboard opens.
4. In the dashboard press Find Donors on a request, add a Donation Camp, then Record a Donation and verify the Certificate ID.
5. Log out, create a second account: it is a normal user and cannot open the Admin Dashboard.

## Database

- MySQL database: `blood_donor_db`
- Schema management: Flyway
- ORM: Spring Data JPA and Hibernate
- Hibernate mode: `validate`
- No fake donor records or fake blood inventory are inserted by migrations
- Public donor search responses omit sensitive contact and address details

See [backend/DATABASE_SETUP.md](../backend/DATABASE_SETUP.md) for setup,
migration verification, environment variables, and test commands.

## Limitations
- The prototype's compatibility and eligibility calculations remain browser-only.
- Login is backed by the Spring Boot service, but production deployment still needs
  HTTPS, secret rotation, and environment-specific security review.
- Set `REQUIRE_LOGIN = true` at the top of `project.js` to make visitors log in before seeing any page.
- Demo donors and blood banks are made up. The two starter camps are examples; an administrator can delete them. Demo records have no phone numbers.
- Mandal and village suggestions exist only for some Telangana districts; users can type any name.

## Put it online (so anyone can open it)
Upload this folder to a static host such as GitHub Pages or Netlify. Everyone can then use the link, but each person still sees only the records saved on their own device.

## Data credit
District names: TheMapsDaily (themapsdaily.com), CC BY 4.0, via the `india-regions` package.

## Next step for real use
Add a backend (Node.js, PHP or Python) with MySQL, secure login, OTP phone verification and consent controls before storing real people's data.
