//! Warning mails for accounts that are about to be deleted for inactivity.
//!
//! The database decides who is due (`users.pending_inactivity_warnings`); this
//! module only sends the mail via Brevo's transactional API and, after a 2xx
//! answer, records it (`users.mark_inactivity_warned`). E-mail addresses are
//! never logged.

use std::time::Duration;

use serde_json::json;
use sqlx::PgPool;
use time::OffsetDateTime;

const BREVO_URL: &str = "https://api.brevo.com/v3/smtp/email";
const SUBJECT: &str = "Dein FinanzQuest-Konto wird bald gelöscht";

pub struct Options {
    pub brevo_api_key: Option<String>,
    pub mail_sender: Option<String>,
    pub app_url: String,
}

#[derive(sqlx::FromRow)]
struct Pending {
    user_id: String,
    email: String,
    name: Option<String>,
    delete_after: OffsetDateTime,
}

pub async fn run(pool: &PgPool, opts: &Options) -> anyhow::Result<()> {
    let (Some(api_key), Some(sender)) = (
        opts.brevo_api_key.as_deref().filter(|s| !s.is_empty()),
        opts.mail_sender.as_deref().filter(|s| !s.is_empty()),
    ) else {
        println!(
            "Inactivity warnings: BREVO_API_KEY or MAIL_SENDER missing, warning mails are disabled."
        );
        return Ok(());
    };

    // user_id is cast to text: sqlx's uuid feature is not enabled.
    let pending: Vec<Pending> = sqlx::query_as(
        "SELECT user_id::text AS user_id, email, name, delete_after \
         FROM users.pending_inactivity_warnings()",
    )
    .fetch_all(pool)
    .await?;
    println!("Inactivity warnings: {} pending.", pending.len());

    let http = reqwest::Client::builder()
        .timeout(Duration::from_secs(30))
        .build()?;
    let (mut sent, mut failed) = (0usize, 0usize);
    for row in &pending {
        match send(&http, api_key, sender, &opts.app_url, row).await {
            Ok(()) => {
                let marked = sqlx::query("SELECT users.mark_inactivity_warned($1::uuid)")
                    .bind(&row.user_id)
                    .execute(pool)
                    .await;
                match marked {
                    Ok(_) => sent += 1,
                    Err(e) => {
                        failed += 1;
                        eprintln!(
                            "Inactivity warning {}: mail sent, marking failed: {e}",
                            row.user_id
                        );
                    }
                }
            }
            Err(e) => {
                failed += 1;
                eprintln!("Inactivity warning {}: {e}", row.user_id);
            }
        }
    }
    println!("Inactivity warnings: {sent} sent, {failed} failed.");
    Ok(())
}

async fn send(
    http: &reqwest::Client,
    api_key: &str,
    sender: &str,
    app_url: &str,
    row: &Pending,
) -> anyhow::Result<()> {
    let (text, html) = render(row.name.as_deref(), row.delete_after, app_url);
    let mut to = json!({ "email": row.email });
    if let Some(name) = row.name.as_deref().map(str::trim).filter(|n| !n.is_empty()) {
        to["name"] = name.into();
    }
    let body = json!({
        "sender": { "name": "FinanzQuest", "email": sender },
        "to": [to],
        "subject": SUBJECT,
        "textContent": text,
        "htmlContent": html,
    });
    let response = http
        .post(BREVO_URL)
        .header("api-key", api_key)
        .json(&body)
        .send()
        .await
        .map_err(|e| anyhow::anyhow!("Brevo request failed: {}", e.without_url()))?;
    let status = response.status();
    if !status.is_success() {
        anyhow::bail!("Brevo answered {status}");
    }
    Ok(())
}

/// dd.mm.yyyy (UTC date)
fn format_date(t: OffsetDateTime) -> String {
    let t = t.to_offset(time::UtcOffset::UTC);
    format!("{:02}.{:02}.{}", t.day(), u8::from(t.month()), t.year())
}

fn escape_html(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

/// Returns (plain text, html).
fn render(name: Option<&str>, delete_after: OffsetDateTime, app_url: &str) -> (String, String) {
    let name = name.map(str::trim).filter(|n| !n.is_empty());
    let greeting = name.map_or_else(|| "Hallo".to_string(), |n| format!("Hallo {n}"));
    let date = format_date(delete_after);
    let link = format!("{}/login", app_url.trim_end_matches('/'));
    let lines = [
        format!(
            "Dein FinanzQuest-Konto wird am {date} gelöscht, weil du dich seit fast zwei Jahren nicht mehr angemeldet hast."
        ),
        format!("Melde dich einfach einmal an, dann bleibt dein Konto erhalten: {link}"),
        "Andernfalls werden dein Konto, deine Depots und dein Lernfortschritt gelöscht."
            .to_string(),
    ];
    let text = format!(
        "{greeting},\n\n{}\n\nDein FinanzQuest-Team\n",
        lines.join("\n\n")
    );
    let (date_h, link_h) = (escape_html(&date), escape_html(&link));
    let html = format!(
        "<p>{}</p>\
         <p>Dein FinanzQuest-Konto wird am <strong>{date_h}</strong> gelöscht, weil du dich seit fast zwei Jahren nicht mehr angemeldet hast.</p>\
         <p>Melde dich einfach einmal an, dann bleibt dein Konto erhalten: <a href=\"{link_h}\">{link_h}</a></p>\
         <p>Andernfalls werden dein Konto, deine Depots und dein Lernfortschritt gelöscht.</p>\
         <p>Dein FinanzQuest-Team</p>",
        escape_html(&format!("{greeting},"))
    );
    (text, html)
}

#[cfg(test)]
mod tests {
    use super::*;
    use time::macros::datetime;

    #[test]
    fn mail_contains_name_date_and_link() {
        let (text, html) = render(
            Some("Ann <x>"),
            datetime!(2026-12-05 23:30 UTC),
            "https://a.b/",
        );
        assert!(text.starts_with("Hallo Ann <x>,"));
        assert!(text.contains("05.12.2026"));
        assert!(text.contains("https://a.b/login"));
        assert!(html.contains("Ann &lt;x&gt;"));
        assert!(!html.contains("<x>"));
    }

    #[test]
    fn greeting_without_name() {
        let (text, _) = render(None, datetime!(2026-12-05 0:00 UTC), "https://a.b");
        assert!(text.starts_with("Hallo,"));
    }
}
