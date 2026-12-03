
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversityRecords.Api.Data;

namespace UniversityRecords.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DatabaseController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DatabaseController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet("health")]
        public async Task<IActionResult> CheckConnection()
        {
            try
            {
                bool connected = await _context.Database.CanConnectAsync();

                if (!connected)
                {
                    return StatusCode(503, new
                    {
                        success = false,
                        message = "Cannot connect to database."
                    });
                }

                return Ok(new
                {
                    success = true,
                    message = "Database connection successful."
                });
            }
            catch (Exception)
            {
                return StatusCode(503, new
                {
                    success = false,
                    message = "Database connection failed."
                });
            }
        }
    }
}
