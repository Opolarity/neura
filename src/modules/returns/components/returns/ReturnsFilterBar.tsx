import { SearchInput } from "@/shared/components/search-input";

interface ReturnsFilterBarProps {
    search: string;
    onSearchChange: (value: string) => void;
}

const ReturnsFilterBar = ({
    search,
    onSearchChange,
}: ReturnsFilterBarProps) => {
    return (
        <div className="flex items-center gap-2">
            <SearchInput
              value={search}
              onSearch={onSearchChange}
              placeholder="Buscar por cliente, documento o código..."
              className="flex-1 max-w-sm w-full"
            />
        </div>
    );
};

export default ReturnsFilterBar;
