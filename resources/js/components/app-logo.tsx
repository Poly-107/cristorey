import BrandWordmark from '@/components/brand-wordmark';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                <AppLogoIcon className="size-5 fill-current text-lavender-dark" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="text-[10px] leading-none font-medium tracking-[0.18em] text-sidebar-foreground/60 uppercase">
                    Funeraria
                </span>
                <BrandWordmark className="mt-0.5 truncate text-[17px] leading-tight" />
            </div>
        </>
    );
}
