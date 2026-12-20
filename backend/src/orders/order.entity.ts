import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';
import { OrderItem } from './order-item.entity.js';

export enum OrderChannel {
  ONLINE = 'ONLINE',
  IN_STORE = 'IN_STORE',
}

export enum Fulfillment {
  DELIVERY = 'DELIVERY',
  PICKUP = 'PICKUP',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  READY_FOR_PICKUP = 'READY_FOR_PICKUP',
  PICKED_UP = 'PICKED_UP',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  phone?: string;
}

const decimalToNumber = {
  to: (value: number) => value,
  from: (value: string) => Number(value),
};

@Entity('orders')
@Index(['userId', 'createdAt'])
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  // Null for walk-in sales in the shop. Kept (as null) if the user is deleted.
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId: number | null;

  @Column({ type: 'enum', enum: OrderChannel })
  channel: OrderChannel;

  @Column({ type: 'enum', enum: Fulfillment })
  fulfillment: Fulfillment;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalToNumber,
  })
  total: number;

  // Stored as JSON text. Null for pickup and walk-in orders.
  @Column({ name: 'shipping_address', type: 'simple-json', nullable: true })
  shippingAddress: ShippingAddress | null;

  // Only the brand and the last 4 digits: never the full card number or CVC
  @Column({
    name: 'payment_brand',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  paymentBrand: string | null;

  @Column({ name: 'payment_last4', type: 'char', length: 4, nullable: true })
  paymentLast4: string | null;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: ['insert'] })
  items: OrderItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
