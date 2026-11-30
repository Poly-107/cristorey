import type { ElementType } from 'react';

type Props = {
    as?: ElementType;
    className?: string;
};

export default function BrandWordmark({ as: Tag = 'span', className = '' }: Props) {
    return <Tag className={`brand-wordmark ${className}`}>Cristo Rey</Tag>;
}
