import { Button } from '@/components/ui/button';

export default function GoogleButton() {
    return (
        <Button variant="outline" className="w-full" asChild>
            <a href="/auth/google">Continue with Google</a>
        </Button>
    );
}
