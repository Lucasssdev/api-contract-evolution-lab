import { Injectable, NotFoundException } from '@nestjs/common';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
  // v4 (mudança INCOMPATÍVEL): pedidos não carregam mais o campo status.
  private orders: Order[] = [
    { id: 1, productId: 1, quantity: 2 },
    { id: 2, productId: 3, quantity: 1 },
  ];
  private nextId = 3;

  findAll(): Order[] {
    return this.orders;
  }

  findOne(id: number): Order {
    const order = this.orders.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    return order;
  }

  create(dto: CreateOrderDto): Order {
    const order: Order = { id: this.nextId++, ...dto };
    this.orders.push(order);
    return order;
  }

  // v2 (mudança COMPATÍVEL): criação de vários pedidos em uma chamada.
  createBulk(dtos: CreateOrderDto[]): Order[] {
    return dtos.map((dto) => this.create(dto));
  }

  // v2 (mudança COMPATÍVEL): consulta usada por GET /products/:id/orders.
  findByProduct(productId: number): Order[] {
    return this.orders.filter((o) => o.productId === productId);
  }

  update(id: number, dto: UpdateOrderDto): Order {
    const order = this.findOne(id);
    // Copia apenas chaves definidas: Object.assign puro copiaria chaves
    // undefined do DTO e removeria campos do recurso na serialização.
    Object.assign(
      order,
      Object.fromEntries(
        Object.entries(dto).filter(([, value]) => value !== undefined),
      ),
    );
    return order;
  }

  remove(id: number): void {
    this.findOne(id);
    this.orders = this.orders.filter((o) => o.id !== id);
  }
}
