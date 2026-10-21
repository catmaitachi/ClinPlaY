import { Navigate, useParams } from 'react-router-dom';

/**
 * A rescisão morou em `pagamentos/rescisoes/:vinculoId` e depois em
 * `contratos/rescisoes/:vinculoId`; desde 20/10/2026 ela fica dentro do contrato.
 */
export function RescisaoNoEnderecoAntigo() {
  const { vinculoId } = useParams();
  return <Navigate to={`../contratos/${vinculoId}/rescisao`} replace />;
}
