import { Column, ForeignKeyColumn, PrimaryColumn, Table, type Generated, type Timestamp } from '@immich/sql-tools';
import { UserTable } from 'src/schema/tables/user.table.js';

@Table('orbit_reservation')
export class OrbitReservationTable {
  @PrimaryColumn({ type: 'uuid' }) id!: string;
  @ForeignKeyColumn(() => UserTable, { onDelete: 'CASCADE', index: false }) owner!: string;
  @Column({ type: 'bigint' }) bytes!: number;
  @Column({ type: 'boolean', default: false }) committed!: Generated<boolean>;
  @Column({ type: 'timestamp with time zone', default: () => 'now()' }) created!: Generated<Timestamp>;
}

@Table('orbit_subscription')
export class OrbitSubscriptionTable {
  @ForeignKeyColumn(() => UserTable, { onDelete: 'CASCADE', primary: true, index: false }) owner!: string;
  @Column({ type: 'text' }) plan!: string;
  @Column({ type: 'timestamp with time zone', default: () => 'now()' }) starts!: Generated<Timestamp>;
  @Column({ type: 'timestamp with time zone' }) expires!: Timestamp;
  @Column({ type: 'timestamp with time zone', nullable: true }) canceled!: Timestamp | null;
}
