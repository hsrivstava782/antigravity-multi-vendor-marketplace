import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Package, MapPin, CheckCircle, Clock, Truck, Star } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../services/api';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import { ORDER_STATUS_LABELS } from '../utils/constants';

const TIMELINE_ICONS: Record<string, any> = {
  pending: Clock,
  confirmed: CheckCircle,
  shipped: Truck,
  delivered: Package,
  cancelled: Package
};

const Orders: React.FC = () => {
  const { orderId } = useParams<{ orderId?: string }>();
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (orderId) {
      fetchOrderDetail(orderId);
    } else {
      fetchOrders();
    }
  }, [orderId]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/orders');
      if (res.data.success) setOrders(res.data.orders);
    } catch (err) {
      toast.error('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrderDetail = async (id: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/orders/${id}`);
      if (res.data.success) setSelectedOrder(res.data.order);
    } catch (err) {
      toast.error('Failed to fetch order details');
    } finally {
      setLoading(false);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const config = ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] || { label: status, color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' };
    return <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${config.color}`}>{config.label}</span>;
  };

  if (loading) return <LoadingSpinner fullScreen />;

  // Single order detail view
  if (orderId && selectedOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <Link to="/orders" className="text-xs text-brand-400 hover:text-brand-300 mb-6 inline-flex items-center gap-1">← Back to Orders</Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-extrabold text-white mb-1">Order #{selectedOrder.orderNumber}</h1>
            <p className="text-xs text-slate-400">{new Date(selectedOrder.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
          </div>
          <StatusBadge status={selectedOrder.status} />
        </div>

        {/* Tracking Timeline */}
        <div className="glass-card rounded-2xl p-6 border border-slate-800 mb-6">
          <h2 className="font-bold text-slate-200 mb-5">Order Timeline</h2>
          <div className="relative pl-8">
            {selectedOrder.timeline?.map((event: any, idx: number) => {
              const Icon = TIMELINE_ICONS[event.status] || CheckCircle;
              const isLast = idx === selectedOrder.timeline.length - 1;
              return (
                <div key={idx} className="relative mb-5 last:mb-0">
                  {!isLast && <div className="absolute left-[-20px] top-6 w-0.5 h-full bg-slate-800"></div>}
                  <div className={`absolute left-[-28px] top-0.5 w-6 h-6 rounded-full flex items-center justify-center border ${isLast ? 'border-brand-500 bg-brand-600' : 'border-slate-700 bg-slate-800'}`}>
                    <Icon size={12} className={isLast ? 'text-white' : 'text-slate-500'} />
                  </div>
                  <div>
                    <p className="font-bold text-sm capitalize text-slate-200">{event.status}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{event.notes}</p>
                    <p className="text-[10px] text-slate-600 mt-1">{new Date(event.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
          {selectedOrder.trackingNumber && (
            <div className="mt-4 pt-4 border-t border-slate-800">
              <p className="text-xs text-slate-400">Tracking Number: <span className="text-brand-400 font-bold">{selectedOrder.trackingNumber}</span></p>
            </div>
          )}
        </div>

        {/* Order Items */}
        <div className="glass-card rounded-2xl p-6 border border-slate-800 mb-6">
          <h2 className="font-bold text-slate-200 mb-5">Items Ordered</h2>
          <div className="space-y-4">
            {selectedOrder.items?.map((item: any) => (
              <div key={item._id} className="flex gap-4 items-center">
                <img
                  src={item.product?.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100'}
                  alt={item.product?.name}
                  className="w-16 h-16 object-cover rounded-xl border border-slate-800"
                />
                <div className="flex-1">
                  <p className="font-semibold text-sm text-slate-200">{item.product?.name || 'Product'}</p>
                  <p className="text-xs text-slate-500">Qty: {item.quantity} × ${item.price}</p>
                </div>
                <p className="font-bold text-brand-400">${(item.price * item.quantity).toFixed(2)}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-800 mt-5 pt-5 space-y-1.5">
            <div className="flex justify-between text-xs"><span className="text-slate-400">Subtotal</span><span className="text-slate-200">${selectedOrder.totalAmount?.toFixed(2)}</span></div>
            <div className="flex justify-between text-xs"><span className="text-slate-400">GST</span><span className="text-slate-200">${selectedOrder.taxAmount?.toFixed(2)}</span></div>
            <div className="flex justify-between text-xs"><span className="text-slate-400">Shipping</span><span className="text-slate-200">${selectedOrder.shippingCost?.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold mt-2"><span className="text-slate-200">Total</span><span className="text-brand-400 text-xl">${selectedOrder.finalAmount?.toFixed(2)}</span></div>
          </div>
        </div>

        {/* Delivery Address */}
        {selectedOrder.deliveryAddress && (
          <div className="glass-card rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-2 mb-4"><MapPin size={16} className="text-brand-400" /><h2 className="font-bold text-slate-200">Delivery Address</h2></div>
            <p className="font-semibold text-slate-300 text-sm">{selectedOrder.deliveryAddress.recipientName}</p>
            <p className="text-xs text-slate-400 mt-1">{selectedOrder.deliveryAddress.street}</p>
            <p className="text-xs text-slate-400">{selectedOrder.deliveryAddress.city}, {selectedOrder.deliveryAddress.state} - {selectedOrder.deliveryAddress.postalCode}</p>
            <p className="text-xs text-slate-500 mt-1">📞 {selectedOrder.deliveryAddress.phone}</p>
          </div>
        )}
      </div>
    );
  }

  // Orders list view
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-extrabold text-white mb-8">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-slate-800 rounded-2xl">
          <Package size={40} className="text-slate-700 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-slate-400 mb-2">No orders yet</h2>
          <p className="text-sm text-slate-500 mb-6">Start shopping to see your orders here.</p>
          <Link to="/products" className="bg-brand-600 hover:bg-brand-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order: any) => (
            <div key={order._id} className="glass-card rounded-2xl p-5 border border-slate-800 hover:border-slate-700 transition">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-bold text-slate-200">{order.orderNumber}</p>
                  <p className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
                {order.items?.slice(0, 4).map((item: any) => (
                  <img
                    key={item._id}
                    src={item.product?.images?.[0]}
                    alt=""
                    className="w-12 h-12 object-cover rounded-lg border border-slate-800 shrink-0"
                  />
                ))}
                {order.items?.length > 4 && (
                  <div className="w-12 h-12 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs text-slate-400 shrink-0">+{order.items.length - 4}</div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <p className="font-extrabold text-lg text-brand-400">${order.finalAmount?.toFixed(2)}</p>
                <Link
                  to={`/orders/${order._id}`}
                  className="text-xs font-bold px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:border-brand-500 hover:text-brand-400 transition"
                >
                  View Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;
