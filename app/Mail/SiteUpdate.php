<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SiteUpdate extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public array $release) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: config('app.name').' '.$this->release['version']);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.site-update');
    }
}
