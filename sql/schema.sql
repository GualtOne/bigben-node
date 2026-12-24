CREATE DATABASE BigBenDB;
GO
USE BigBenDB;
GO

CREATE TABLE dbo.branches (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(200) NOT NULL,
    address NVARCHAR(500) NULL,
    phone NVARCHAR(50) NULL,
    email NVARCHAR(100) NULL,
    status NVARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE dbo.users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    username NVARCHAR(100) NOT NULL UNIQUE,
    password_hash NVARCHAR(255) NOT NULL,
    role NVARCHAR(30) NOT NULL CHECK (role IN ('admin','branch_manager','manager')),
    branch_id INT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT fk_users_branch FOREIGN KEY (branch_id) REFERENCES dbo.branches(id)
);

CREATE TABLE dbo.clients (
    id INT IDENTITY(1,1) PRIMARY KEY,
    full_name NVARCHAR(200) NOT NULL,
    phone NVARCHAR(50) NULL,
    email NVARCHAR(100) NULL,
    birth_date DATE NULL,
    branch_id INT NOT NULL,
    client_type NVARCHAR(20) NOT NULL DEFAULT 'student' CHECK (client_type IN ('student','guardian')),
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT fk_clients_branch FOREIGN KEY (branch_id) REFERENCES dbo.branches(id)
);
CREATE INDEX ix_clients_branch ON dbo.clients(branch_id);

CREATE TABLE dbo.students (
    id INT IDENTITY(1,1) PRIMARY KEY,
    client_id INT NOT NULL,
    status NVARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','expelled','graduated')),
    enrollment_date DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    CONSTRAINT fk_students_client FOREIGN KEY (client_id) REFERENCES dbo.clients(id)
);
CREATE INDEX ix_students_client ON dbo.students(client_id);
CREATE INDEX ix_students_status ON dbo.students(status);

CREATE TABLE dbo.course_groups (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(200) NOT NULL,
    branch_id INT NOT NULL,
    teacher_name NVARCHAR(200) NULL,
    start_date DATE NULL,
    end_date DATE NULL,
    status NVARCHAR(20) NOT NULL DEFAULT 'active',
    CONSTRAINT fk_groups_branch FOREIGN KEY (branch_id) REFERENCES dbo.branches(id)
);
CREATE INDEX ix_groups_branch ON dbo.course_groups(branch_id);

CREATE TABLE dbo.enrollments (
    id INT IDENTITY(1,1) PRIMARY KEY,
    student_id INT NOT NULL,
    group_id INT NOT NULL,
    enrolled_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    status NVARCHAR(20) NOT NULL DEFAULT 'active',
    CONSTRAINT fk_enroll_student FOREIGN KEY (student_id) REFERENCES dbo.students(id),
    CONSTRAINT fk_enroll_group FOREIGN KEY (group_id) REFERENCES dbo.course_groups(id)
);
CREATE INDEX ix_enroll_student ON dbo.enrollments(student_id);
CREATE INDEX ix_enroll_group ON dbo.enrollments(group_id);

CREATE TABLE dbo.payments (
    id INT IDENTITY(1,1) PRIMARY KEY,
    student_id INT NOT NULL,
    branch_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    payment_date DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    payment_type NVARCHAR(20) NOT NULL DEFAULT 'tuition' CHECK (payment_type IN ('tuition','other')),
    description NVARCHAR(500) NULL,
    CONSTRAINT fk_payments_student FOREIGN KEY (student_id) REFERENCES dbo.students(id),
    CONSTRAINT fk_payments_branch FOREIGN KEY (branch_id) REFERENCES dbo.branches(id)
);
CREATE INDEX ix_payments_branch_date ON dbo.payments(branch_id, payment_date);

CREATE TABLE dbo.attendance (
    id INT IDENTITY(1,1) PRIMARY KEY,
    enrollment_id INT NOT NULL,
    date DATE NOT NULL,
    present BIT NOT NULL DEFAULT 1,
    CONSTRAINT fk_att_enrollment FOREIGN KEY (enrollment_id) REFERENCES dbo.enrollments(id)
);
GO