import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('email_verification_tokens')
export class EmailVerificationToken {
    @PrimaryColumn({ type: 'char', length: 36 })
    id: string;

    @Index()
    @Column({ type: 'varchar', length: 255 })
    email: string;

    @Column({ type: 'varchar', length: 6 })
    token: string;

    /** Guesses made so far: see AuthService.verifyEmailAndRegister. */
    @Column({ type: 'tinyint', default: 0 })
    attempts: number;

    @Column({ name: 'expires_at', type: 'timestamp' })
    expiresAt: Date;

    @Column({ name: 'created_at', type: 'timestamp' })
    createdAt: Date;
}