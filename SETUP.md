# UniversityRecordsSystem – Setup Guide

## 1. Project Overview

UniversityRecordsSystem is a university records management system built with:

- **Backend:** ASP.NET Core Web API (.NET 8)
- **Database:** Microsoft SQL Server
- **Frontend:** HTML, CSS, JavaScript
- **Authentication:** BCrypt password hashing and server-side session authentication
- **Authorization:** Role-Based Access Control (RBAC)
- **API Documentation:** Swagger / OpenAPI

The system supports five roles:

- Student
- Lecturer
- Registrar
- Security Auditor
- System Administrator

## 2. Prerequisites

Install the following software before running the project:

| Software | Requirement |
|---|---|
| Git | Latest stable version |
| .NET SDK | .NET 8 |
| SQL Server | A compatible SQL Server instance |
| Visual Studio Code | Recommended |
| Live Server extension | For running the frontend |
| SQL Server Management Studio (SSMS) | Recommended for database management |

Verify the .NET installation:

```powershell
dotnet --version
```

The installed SDK should be version 8.x.

## 3. Clone the Repository

Open PowerShell and run:

```powershell
git clone https://github.com/huynhngochien6210/UniversityRecordsSystem.git

cd UniversityRecordsSystem
```

Open the project in Visual Studio Code:

```powershell
code .
```

## 4. Database Configuration

The backend uses Microsoft SQL Server.

### Step 1: Prepare SQL Server

Make sure SQL Server is installed and running, or that you have access to the SQL Server instance used by the project.

### Step 2: Prepare the Database

Create the project database and execute the database schema and seed-data scripts supplied with the project.

**Important:** The exact database name and SQL script filenames must be confirmed from the project's database files. Do not create an empty database and assume the application will generate all tables automatically.

The database must contain the tables, views, relationships, and triggers required by the application.

### Step 3: Configure the Connection String

Navigate to the backend project:

```powershell
cd backend/UniversityRecords.Api
```

Initialize .NET User Secrets:

```powershell
dotnet user-secrets init
```

Configure the database connection string:

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "YOUR_SQL_SERVER_CONNECTION_STRING"
```

Replace the placeholder with your own SQL Server connection string.

Never commit real database credentials to GitHub.

## 5. Configure Email and OTP (Optional)

Email-related features require SMTP configuration.

Configure the following settings through .NET User Secrets:

```powershell
dotnet user-secrets set "EmailSettings:SmtpServer" "YOUR_SMTP_SERVER"

dotnet user-secrets set "EmailSettings:SmtpPort" "YOUR_SMTP_PORT"

dotnet user-secrets set "EmailSettings:SenderEmail" "YOUR_EMAIL_ADDRESS"

dotnet user-secrets set "EmailSettings:AppPassword" "YOUR_EMAIL_APP_PASSWORD"

dotnet user-secrets set "OtpSettings:Secret" "YOUR_OTP_SECRET"
```

Use your own SMTP credentials and OTP secret.

Do not upload these values to GitHub.

If you only need to test login, authorization, and academic-record features, configure the database first. Email configuration is needed for email-dependent functionality.

## 6. Run the Backend API

Open a terminal in the backend project directory:

```powershell
cd backend/UniversityRecords.Api
```

Restore dependencies:

```powershell
dotnet restore
```

Build the project:

```powershell
dotnet build
```

Run the API:

```powershell
dotnet run
```

The API is expected to run at:

```text
http://localhost:5049
```

Open Swagger in your browser:

```text
http://localhost:5049/swagger
```

Swagger provides an interface for viewing and testing API endpoints.

If the API starts on a different port, use the address displayed in the terminal and check the launch settings.

## 7. Run the Frontend

The frontend is a static HTML/CSS/JavaScript application.

1. Open the repository in Visual Studio Code.
2. Open the frontend's `index.html` file.
3. Right-click the file.
4. Select **Open with Live Server**.

The expected frontend address is:

```text
http://127.0.0.1:5500
```

Keep the backend API running while using the frontend.

The frontend communicates with the backend API at:

```text
http://127.0.0.1:5049
```

The frontend and backend must use the configured CORS origins correctly.

## 8. Authentication and Authorization

The system implements:

- BCrypt password hashing.
- Generic login error messages.
- Disabled-account rejection.
- Server-side session authentication.
- Session expiration.
- Session invalidation on logout.
- Role-Based Access Control (RBAC).
- Record-level authorization.
- Audit logging for important security events.

The application enforces authorization on the backend. Frontend navigation restrictions are not a replacement for backend authorization.

## 9. Testing

Before testing, ensure:

- SQL Server is running.
- The project database has been created and populated.
- The connection string is configured.
- The backend API builds successfully.
- The frontend can connect to the API.

Use the project's test cases to verify:

- Authentication and session management.
- Role-based access control.
- Student record ownership.
- Lecturer course assignments.
- Grade modification restrictions.
- SQL injection protection.
- Stored XSS protection.
- Audit logging.
- Email OTP functionality, when SMTP is configured.

## 10. Troubleshooting

### Database connection failure

Check:

- SQL Server is running.
- The connection string is correct.
- The database exists.
- The SQL Server account has the required permissions.

### Backend build failure

Run:

```powershell
dotnet restore
dotnet build
```

Check the error messages for missing dependencies or configuration issues.

### Swagger cannot be accessed

Confirm that the backend is running and use the actual HTTP/HTTPS URL printed in the terminal.

### Frontend cannot connect to the API

Check:

- Backend is running.
- API URL in the frontend is correct.
- CORS configuration allows the frontend origin.
- Both applications are using the expected ports.

### Login fails

Check that:

- The database contains valid user accounts.
- Passwords are stored using the expected BCrypt hash format.
- User accounts are active.
- User roles are correctly assigned.

## 11. Security Notes

- Never commit passwords, database credentials, SMTP app passwords, or OTP secrets.
- Use .NET User Secrets for local development configuration.
- Do not expose production credentials in source code.
- Use HTTPS and secure cookie settings in production.
- Use dedicated, least-privilege database credentials.

## 12. Project Repository

GitHub:

https://github.com/huynhngochien6210/UniversityRecordsSystem

For setup problems, check the project README and contact the project maintainer.