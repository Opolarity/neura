import { useState } from "react";
import { usePOS } from "../hooks/usePOS";
import POSHeader from "../components/pos/POSHeader";
import POSStepIndicator from "../components/pos/POSStepIndicator";
import POSWizardNavigation from "../components/pos/POSWizardNavigation";
import POSSummary from "../components/pos/POSSummary";
import POSSessionModal from "../components/pos/POSSessionModal";
import POSCloseSessionModal from "../components/pos/POSCloseSessionModal";
import POSSkeleton from "../components/pos/POSSkeleton";
import ConfigurationStep from "../components/pos/steps/ConfigurationStep";
import ProductsStep from "../components/pos/steps/ProductsStep";
import CustomerDataStep from "../components/pos/steps/CustomerDataStep";
import ShippingStep from "../components/pos/steps/ShippingStep";
import PaymentStep from "../components/pos/steps/PaymentStep";
import InvoicingStep from "../components/pos/steps/InvoicingStep";
import type { POSStep } from "../types/POS.types";

export default function POS() {
  const pos = usePOS();
  const [quickEmissionTypeCode, setQuickEmissionTypeCode] = useState<string | null>(null);

  const handleQuickEmission = async (typeCode: string) => {
    setQuickEmissionTypeCode(typeCode);
    await pos.submitOrder();
  };

  // Mientras carga se ve el punto de venta con su barra, los pasos y el primer
  // paso en gris, no un «Cargando…» que tape la página.
  const loadingPOS = pos.loading || pos.sessionLoading;

  // No active session - show open session modal
  if (!loadingPOS && !pos.hasActiveSession) {
    return (
      <div className="h-screen flex items-center justify-center bg-muted">
        <POSSessionModal
          isOpen={true}
          isOpening={pos.openingSession}
          onOpen={pos.openSession}
        />
      </div>
    );
  }

  // Determine if we can proceed to next step
  const canProceedNext = pos.canProceedToStep((pos.currentStep + 1) as POSStep);

  return (
    <div className="h-[calc(100vh-73px)] flex flex-col bg-muted -m-[15px]">
      {/* Header */}
      {/* Sin sesión cargada todavía no hay caja que cerrar al salir. */}
      <POSHeader session={pos.session} onExit={loadingPOS ? () => {} : pos.exitPOS} />

      {/* Step indicator */}
      <div className="bg-white border-b py-2">
        <POSStepIndicator
          currentStep={pos.currentStep}
          requiresShipping={pos.customer.requiresShipping}
          onStepClick={pos.goToStep}
          canProceedToStep={pos.canProceedToStep}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-auto">
        <div className="flex items-start">
          {/* Step content */}
          <div className="flex-1 p-6 overflow-auto">
            {loadingPOS ? (
              <POSSkeleton />
            ) : (
            <>
            {pos.currentStep === 1 && (
              <ConfigurationStep
                priceLists={pos.priceLists}
                userWarehouseName={pos.userWarehouseName}
                onConfirm={pos.confirmConfiguration}
                onReset={pos.resetAll}
              />
            )}

            {pos.currentStep === 2 && pos.formData && (
              <CustomerDataStep
                customer={pos.customer}
                documentTypes={pos.formData.documentTypes}
                clientFound={pos.clientFound}
                searchingClient={pos.searchingClient}
                onUpdateCustomer={pos.updateCustomer}
                onSearchClient={pos.searchClient}
              />
            )}

            {pos.currentStep === 3 && (
              <ProductsStep
                searchQuery={pos.searchQuery}
                onSearchChange={pos.setSearchQuery}
                onScan={pos.handleScan}
                products={pos.paginatedProducts}
                productsLoading={pos.productsLoading}
                cart={pos.cart}
                onAddToCart={pos.addToCart}
                onUpdateQuantity={pos.updateCartItem}
                onRemoveFromCart={pos.removeFromCart}
                pagination={pos.productPagination}
                onPageChange={pos.handleProductPageChange}
                priceListId={pos.configuration?.priceListId || ""}
                total={pos.total}
                subtotal={pos.subtotal}
                discountAmount={pos.discountAmount}
                stockTypes={pos.formData?.stockTypes || []}
                selectedStockTypeId={pos.selectedStockTypeId}
                onStockTypeChange={pos.setSelectedStockTypeId}
                orderDiscounts={pos.orderDiscounts}
                onAddOrderDiscount={pos.addOrderDiscount}
                onRemoveOrderDiscount={pos.removeOrderDiscount}
                appliedRules={pos.appliedRules}
                ruleDiscounts={pos.ruleDiscounts}
                shippingRule={pos.shippingRule}
                ruleApplications={pos.ruleApplications}
                variationRuleSavings={pos.variationRuleSavings}
                cartRuleLabels={pos.cartRuleLabels}
                couponCode={pos.couponCode}
                couponError={pos.couponError}
                onApplyCoupon={pos.applyCoupon}
                onRemoveCoupon={pos.removeCoupon}
                onClearCouponError={pos.clearCouponError}
                customerName={pos.customer.customerName}
                customerLastname={pos.customer.customerLastname}
                customerDocumentNumber={pos.customer.documentNumber}
                isAnonymousPurchase={pos.isAnonymousPurchase}
              />
            )}

            {pos.currentStep === 4 && pos.formData && (
              <ShippingStep
                shipping={pos.shipping}
                countries={pos.formData.countries}
                states={pos.formData.states}
                cities={pos.formData.cities}
                neighborhoods={pos.formData.neighborhoods}
                shippingCosts={pos.availableShippingCosts}
                onUpdateShipping={pos.updateShipping}
              />
            )}

            {pos.currentStep === 5 && pos.formData && (
              <PaymentStep
                customer={pos.customer}
                cart={pos.cart}
                payments={pos.payments}
                currentPayment={pos.currentPayment}
                paymentMethods={pos.filteredPaymentMethods}
                businessAccounts={pos.businessAccounts}
                subtotal={pos.subtotal}
                discountAmount={pos.discountAmount}
                shippingCost={pos.shippingCostValue}
                total={pos.total}
                totalPaid={pos.totalPaid}
                changeAmount={pos.changeAmount}
                canFinalize={pos.canFinalize}
                onUpdateCurrentPayment={pos.updateCurrentPayment}
                onAddPayment={pos.addPayment}
                onRemovePayment={pos.removePayment}
                changeEntries={pos.changeEntries}
                currentChangeEntry={pos.currentChangeEntry}
                onUpdateCurrentChangeEntry={pos.updateCurrentChangeEntry}
                onAddChangeEntry={pos.addChangeEntry}
                onRemoveChangeEntry={pos.removeChangeEntry}
              />
            )}

            {pos.currentStep === 6 && pos.createdOrderId && pos.createdOrderSaleTypeId && (
              <InvoicingStep
                orderId={pos.createdOrderId}
                orderTotal={pos.total}
                saleTypeId={pos.createdOrderSaleTypeId}
                onNewSale={pos.resetForNewSale}
                autoEmitTypeCode={quickEmissionTypeCode}
                onAutoEmitComplete={() => setQuickEmissionTypeCode(null)}
              />
            )}
            </>
            )}
          </div>

          {/* Summary sidebar - visible from step 4 to 5 */}
          {!loadingPOS && pos.currentStep >= 4 && (
            <div className="p-6 pl-0">
              <POSSummary
                cart={pos.cart}
                customer={pos.customer}
                subtotal={pos.subtotal}
                discountAmount={pos.discountAmount}
                ruleDiscounts={pos.ruleDiscounts}
                shippingRule={pos.shippingRule}
                ruleApplications={pos.ruleApplications}
                shippingCost={pos.shippingCostValue}
                total={pos.total}

              />
            </div>
          )}
        </div>
      </div>

      {/* Navigation footer - hidden on step 1 since ConfigurationStep has its own button */}
      {!loadingPOS && pos.currentStep > 1 && (
        <POSWizardNavigation
          currentStep={pos.currentStep}
          canProceedNext={canProceedNext}
          canFinalize={pos.canFinalize}
          saving={pos.saving}
          onNext={pos.nextStep}
          onBack={pos.prevStep}
          onFinalize={pos.submitOrder}
          onReset={pos.resetAll}
          onAnonymousPurchase={pos.currentStep === 2 ? pos.handleAnonymousPurchase : undefined}
          onNewSale={pos.resetForNewSale}
          onQuickEmission={pos.currentStep === 5 ? handleQuickEmission : undefined}
        />
      )}

      {/* Close session modal */}
      <POSCloseSessionModal
        isOpen={pos.showCloseSessionModal}
        session={pos.session}
        totalCashSales={pos.sessionTotalCashSales}
        expectedAmount={pos.sessionExpectedAmount}
        otherIngresos={pos.sessionOtherIngresos}
        otherEgresos={pos.sessionOtherEgresos}
        isClosing={pos.closingSession}
        onClose={pos.handleCloseSession}
        onCancel={pos.cancelCloseSession}
      />
    </div>
  );
}
