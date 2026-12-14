<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\URL;

class SiteUpdate extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public array $release, public User $user) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: config('app.name').' '.$this->release['version']);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.site-update', with: ['unsubscribe' => $this->unsubscribeUrl()]);
    }

    public function headers(): Headers
    {
        return new Headers(text: [
            'List-Unsubscribe' => '<'.$this->unsubscribeUrl().'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ]);
    }

    private function unsubscribeUrl(): string
    {
        return URL::signedRoute('unsubscribe', $this->user);
    }
}
