using System;

Console.Write("Enter new password: ");
string password = Console.ReadLine() ?? "";

if (string.IsNullOrWhiteSpace(password))
{
    Console.WriteLine("Password cannot be empty.");
    return;
}

string hash = BCrypt.Net.BCrypt.HashPassword(password);

Console.WriteLine("\nBCrypt hash:");
Console.WriteLine(hash);

Console.WriteLine("\nVerification:");
Console.WriteLine(BCrypt.Net.BCrypt.Verify(password, hash));
