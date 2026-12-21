import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Download } from 'lucide-react';

export interface ReceiptItem {
    name: string;
    quantity: number;
    price: number;
    notes?: string | null;
}

export interface ReceiptData {
    id: string | number;
    customerName: string;
    tableNumber?: string | number | null;
    createdAt: string;
    status: string;
    paymentStatus?: string;
    paymentMethod?: string | null;
    paidAt?: string | null;
    items: ReceiptItem[];
    subtotal: number;
    taxAmount: number;
    taxRatePercent?: number;
    total: number;
    notes?: string | null;
}

interface ReceiptPreviewModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    receipt: ReceiptData | null;
}

const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);

const formatDateTime = (dateString: string) =>
    new Date(dateString).toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

const formatStatus = (status: string) => {
    switch (status.toLowerCase()) {
        case 'completed':
            return 'Lunas / Selesai';
        case 'paid':
            return 'Lunas';
        case 'preparing':
            return 'Diproses';
        case 'pending':
            return 'Menunggu';
        case 'cancelled':
        case 'failed':
            return 'Dibatalkan';
        default:
            return status;
    }
};

export function ReceiptPreviewModal({ open, onOpenChange, receipt }: ReceiptPreviewModalProps) {
    if (!receipt) return null;

    const handleDownloadPdf = () => {
        const previousTitle = document.title;
        document.title = `Struk-MejaPayIt-${receipt.id}`;
        window.print();
        window.setTimeout(() => {
            document.title = previousTitle;
        }, 500);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-sm overflow-y-auto rounded-xl p-4 sm:p-5">
                <DialogHeader className="print:hidden">
                    <DialogTitle className="text-base sm:text-lg">Pratinjau Struk</DialogTitle>
                    <DialogDescription className="text-xs sm:text-sm">
                        Pratinjau struk digital. Klik Download PDF untuk menyimpan atau mencetak.
                    </DialogDescription>
                </DialogHeader>

                {/* Printable Receipt Paper */}
                <div
                    id="receipt-print-area"
                    className="mx-auto w-full rounded-lg border border-dashed border-gray-300 bg-white p-4 font-mono text-xs text-gray-900 shadow-xs"
                >
                    {/* Header */}
                    <div className="flex flex-col items-center border-b border-dashed border-gray-400 pb-3 text-center">
                        <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white print:bg-black">
                            <AppLogoIcon className="h-5 w-5 fill-current" />
                        </div>
                        <h2 className="text-base font-bold tracking-wide">MEJAPAYIT</h2>
                        <p className="text-[11px] text-gray-600">Point of Sale System</p>
                    </div>

                    {/* Meta Info */}
                    <div className="space-y-1 border-b border-dashed border-gray-400 py-3 text-[11px]">
                        <div className="flex justify-between gap-2">
                            <span className="text-gray-600">No. Order</span>
                            <span className="max-w-[170px] truncate text-right font-semibold">#{receipt.id}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                            <span className="text-gray-600">Tanggal</span>
                            <span className="text-right">{formatDateTime(receipt.createdAt)}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                            <span className="text-gray-600">Pelanggan</span>
                            <span className="text-right font-medium">{receipt.customerName}</span>
                        </div>
                        {receipt.tableNumber !== undefined && receipt.tableNumber !== null && (
                            <div className="flex justify-between gap-2">
                                <span className="text-gray-600">Meja</span>
                                <span className="text-right font-medium">Meja {receipt.tableNumber}</span>
                            </div>
                        )}
                        <div className="flex justify-between gap-2">
                            <span className="text-gray-600">Status</span>
                            <span className="text-right font-medium">{formatStatus(receipt.paymentStatus || receipt.status)}</span>
                        </div>
                    </div>

                    {/* Items */}
                    <div className="space-y-2 border-b border-dashed border-gray-400 py-3">
                        {receipt.items.map((item, idx) => (
                            <div key={`${item.name}-${idx}`}>
                                <div className="flex justify-between gap-2 font-medium">
                                    <span>{item.name}</span>
                                    <span className="whitespace-nowrap">{formatRupiah(item.price * item.quantity)}</span>
                                </div>
                                <div className="text-[11px] text-gray-600">
                                    {item.quantity} x {formatRupiah(item.price)}
                                </div>
                                {item.notes && <div className="text-[10px] italic text-gray-500">Catatan: {item.notes}</div>}
                            </div>
                        ))}
                    </div>

                    {/* Totals */}
                    <div className="space-y-1 border-b border-dashed border-gray-400 py-3 text-[11px]">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Subtotal</span>
                            <span>{formatRupiah(receipt.subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">
                                Pajak{receipt.taxRatePercent !== undefined ? ` (${receipt.taxRatePercent}%)` : ''}
                            </span>
                            <span>{formatRupiah(receipt.taxAmount)}</span>
                        </div>
                        <div className="flex justify-between border-t border-dashed border-gray-300 pt-1.5 text-sm font-bold">
                            <span>TOTAL</span>
                            <span>{formatRupiah(receipt.total)}</span>
                        </div>
                    </div>

                    {/* Payment Info */}
                    {(receipt.paymentMethod || receipt.paidAt) && (
                        <div className="space-y-1 border-b border-dashed border-gray-400 py-2.5 text-[11px]">
                            {receipt.paymentMethod && (
                                <div className="flex justify-between gap-2">
                                    <span className="text-gray-600">Pembayaran</span>
                                    <span className="text-right uppercase">{receipt.paymentMethod}</span>
                                </div>
                            )}
                            {receipt.paidAt && (
                                <div className="flex justify-between gap-2">
                                    <span className="text-gray-600">Waktu Bayar</span>
                                    <span className="text-right">{formatDateTime(receipt.paidAt)}</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Notes */}
                    {receipt.notes && (
                        <div className="border-b border-dashed border-gray-400 py-2 text-[11px] text-gray-600">
                            <span className="font-medium">Catatan:</span> {receipt.notes}
                        </div>
                    )}

                    {/* Footer */}
                    <div className="pt-3 text-center text-[11px] text-gray-600">
                        <p className="font-medium text-gray-800">Terima kasih atas kunjungan Anda!</p>
                        <p className="mt-0.5">Simpan struk ini sebagai bukti pembayaran.</p>
                    </div>
                </div>

                <DialogFooter className="flex-row gap-2 sm:justify-end print:hidden">
                    <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => onOpenChange(false)}>
                        Tutup
                    </Button>
                    <Button className="flex-1 sm:flex-none" onClick={handleDownloadPdf}>
                        <Download className="mr-1.5 h-4 w-4" />
                        Download PDF
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
