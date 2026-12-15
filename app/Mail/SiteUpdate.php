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

    public string $unsubscribe;

    public function __construct(public array $release, User $user)
    {
        $this->unsubscribe = URL::signedRoute('unsubscribe', $user);
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: config('app.name').' '.$this->release['version']);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.site-update', with: ['unsubscribe' => $this->unsubscribe]);
    }

    public function headers(): Headers
    {
        return new Headers(text: [
            'List-Unsubscribe' => '<'.$this->unsubscribe.'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ]);
    }
}
