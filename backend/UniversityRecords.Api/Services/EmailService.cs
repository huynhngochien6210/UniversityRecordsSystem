
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;
using UniversityRecords.Api.Configurations;

namespace UniversityRecords.Api.Services;

public class EmailService : IDisposable
{
    private readonly EmailSettings _settings;
    private readonly SmtpClient _client;
    private readonly SemaphoreSlim _semaphore = new(1, 1);

    public EmailService(IOptions<EmailSettings> options)
    {
        _settings = options.Value;
        _client = new SmtpClient();
    }

    private async Task ConnectAsync()
    {
        // Reuse the existing SMTP connection when possible.
        if (_client.IsConnected && _client.IsAuthenticated)
        {
            try
            {
                await _client.NoOpAsync();
                return;
            }
            catch
            {
                await DisconnectQuietlyAsync();
            }
        }

        await DisconnectQuietlyAsync();

        await _client.ConnectAsync(
            _settings.SmtpServer,
            _settings.SmtpPort,
            SecureSocketOptions.StartTls
        );

        await _client.AuthenticateAsync(
            _settings.SenderEmail,
            _settings.AppPassword
        );
    }

    private async Task DisconnectQuietlyAsync()
    {
        try
        {
            if (_client.IsConnected)
            {
                await _client.DisconnectAsync(true);
            }
        }
        catch
        {
            // Ignore errors while cleaning up a broken connection.
        }
    }

    public async Task SendEmailAsync(
        string recipient,
        string subject,
        string body)
    {
        await _semaphore.WaitAsync();

        try
        {
            await ConnectAsync();

            var message = new MimeMessage();

            message.From.Add(
                new MailboxAddress(
                    "University Records System",
                    _settings.SenderEmail
                )
            );

            message.To.Add(MailboxAddress.Parse(recipient));
            message.Subject = subject;

            message.Body = new TextPart("plain")
            {
                Text = body
            };

            var request = new SendRequest(message);

            await _client.SendAsync(request);
        }
        catch
        {
            await DisconnectQuietlyAsync();
            throw;
        }
        finally
        {
            _semaphore.Release();
        }
    }

    public void Dispose()
    {
        _client.Dispose();
        _semaphore.Dispose();
    }
}
