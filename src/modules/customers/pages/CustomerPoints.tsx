import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import PaginationBar from "@/shared/components/pagination-bar/PaginationBar";
import { useCustomerPoints } from "../hooks/useCustomerPoints";
import { CustomerPointsTable } from "../components/CustomerPointsTable";
import { SearchInput } from "@/shared/components/search-input";

const CustomerPoints = () => {
  const {
    data,
    loading,
    search,
    pagination,
    handleSearchChange,
    handlePageChange,
    handlePageSizeChange,
  } = useCustomerPoints();

  return (
    <div className="h-full min-h-0 flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-foreground">Puntos de clientes</h1>

      <Card className="flex flex-col min-h-0 overflow-hidden">
        <CardHeader className="!p-4">
          <SearchInput
            value={search}
            onSearch={handleSearchChange}
            placeholder="Buscar por nombre o documento..."
            className="max-w-sm"
          />
        </CardHeader>
        <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
          <CustomerPointsTable data={data} loading={loading} pageSize={pagination.p_size} />
        </CardContent>
        <CardFooter className="!p-0">
          <PaginationBar
            pagination={pagination}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </CardFooter>
      </Card>
    </div>
  );
};

export default CustomerPoints;
