import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/api";
import { CreditCard, ArrowLeft } from "lucide-react";

function CheckoutForm({
  clientSecret,
  orderId,
  paymentMethod,
}: {
  clientSecret: string;
  orderId: string;
  paymentMethod: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/order-confirmation?orderId=${encodeURIComponent(orderId)}&confirmed=true`,
        },
      });

      if (error) {
        toast({
          title: "Erro no pagamento",
          description: error.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao processar pagamento",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 md:space-y-6">
      <div className="space-y-2">
        <label className="text-xs sm:text-sm font-medium block">{paymentMethod === "pix" || paymentMethod === "pix_stripe" ? "Pagamento por PIX" : "Dados do Cartão"}</label>
        <div className="w-full overflow-x-hidden">
          <PaymentElement />
        </div>
      </div>
      
      <Button
        type="submit"
        className="w-full text-xs sm:text-sm py-2 sm:py-3"
        disabled={!stripe || !elements || isLoading}
        data-testid="button-pay"
      >
        {isLoading ? "Processando..." : paymentMethod === "pix" || paymentMethod === "pix_stripe" ? "Gerar PIX" : "Confirmar Pagamento"}
      </Button>
    </form>
  );
}

export default function CheckoutPage() {
  const location = useLocation();
  const [, navigate] = useLocation();
  const [clientSecret, setClientSecret] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null);
  const [orderId, setOrderId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const params = new URLSearchParams(location[0].split("?")[1]);
    const orderIdParam = params.get("orderId");
    const tenantSlug = params.get("tenantSlug");
    const tenantId = params.get("tenantId");

    if (orderIdParam && (tenantSlug || tenantId)) {
      setOrderId(orderIdParam);
      createPaymentIntent(orderIdParam, tenantSlug, tenantId);
    } else {
      setIsLoading(false);
    }
  }, []);

  const handleGoBack = () => {
    navigate("/");
  };

  const createPaymentIntent = async (orderId: string, tenantSlug: string | null, tenantId: string | null) => {
    try {
      let resolvedSlug = tenantSlug;
      if (!resolvedSlug && tenantId) {
        const tenant = await apiRequest("GET", `/api/tenants/${encodeURIComponent(tenantId)}`);
        resolvedSlug = tenant?.slug || null;
      }
      if (!resolvedSlug) throw new Error("Restaurante não encontrado para iniciar o pagamento.");
      const keyResponse = await fetch(`/api/storefront/${encodeURIComponent(resolvedSlug)}/stripe-key`);
      if (!keyResponse.ok) throw new Error("Não foi possível carregar a configuração de pagamento do restaurante.");
      const { publicKey } = await keyResponse.json();
      if (!publicKey) throw new Error("O restaurante ainda não configurou pagamentos com cartão.");
      setStripePromise(loadStripe(publicKey));

      const response = await apiRequest("POST", "/api/payments/create-intent", {
        orderId,
      });

      if (!response?.clientSecret) throw new Error("O serviço não retornou uma sessão de pagamento válida.");
      setClientSecret(response.clientSecret);
      setPaymentMethod(response.paymentMethod || "card");
    } catch (error) {
      console.error("Payment intent error:", error);
      toast({
        title: "Erro no pagamento",
        description: error instanceof Error ? error.message : "Não foi possível iniciar o pagamento.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-6 text-center">
          <h1 className="text-xl font-bold mb-4">Erro ao processar</h1>
          <p className="text-muted-foreground mb-6">
            Não foi possível criar a sessão de pagamento
          </p>
          <Button onClick={() => window.history.back()}>Voltar</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-4 py-3 md:py-4 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleGoBack}
            data-testid="button-back"
            className="h-9 w-9"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 md:h-6 w-5 md:w-6 text-primary" />
            <h1 className="text-lg md:text-xl font-bold truncate">Finalizar Pagamento</h1>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-6 md:py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Card className="p-6 md:p-8">
            <p className="text-muted-foreground text-center mb-6 text-xs md:text-sm">Preencha seus dados para confirmar o pedido</p>
            <Elements
              stripe={stripePromise}
              options={{ clientSecret }}
            >
              <CheckoutForm clientSecret={clientSecret} orderId={orderId} paymentMethod={paymentMethod} />
            </Elements>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
